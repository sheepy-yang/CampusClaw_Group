#!/usr/bin/env python3
"""Exercise a test teacher's normal correction, confirmation and publication flow.

This deliberately changes only the selected choice option to the immutable
source snippet already cited by that question. It never edits a citation or
quality status. Use only with a disposable/demo candidate, not a teacher's
unreviewed production material.
"""

import argparse
import json
import urllib.request


def request(base, path, token=None, body=None):
    data = None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8")
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(base + path, data=data, headers=headers,
                                 method="POST" if body is not None else "GET")
    with urllib.request.urlopen(req, timeout=30) as response:
        return json.load(response)


def server_citation(item):
    names = {"sourceId": "SourceID", "sourceVersion": "SourceVersion",
             "chunkId": "ChunkID", "characterStart": "CharacterStart",
             "characterEnd": "CharacterEnd", "contentHash": "ContentHash",
             "snippet": "Snippet"}
    return {key: item.get(key, item.get(alias)) for key, alias in names.items()}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://127.0.0.1:18088")
    parser.add_argument("--content-id", required=True)
    args = parser.parse_args()
    base = args.base_url.rstrip("/")
    teacher = request(base, "/api/v1/auth/login", body={"username": "teacher", "password": "demo123"})["token"]
    path = "/api/v1/contents/" + args.content_id
    content = request(base, path, teacher)
    if content["kind"] != "exercises" or content["status"] != "needs_revision":
        raise SystemExit("expected a needs_revision exercise candidate")
    issues = content["lastReview"]["report"]["issues"]
    if not any(issue["code"] == "ANSWER_NOT_GROUNDED" for issue in issues):
        raise SystemExit("candidate does not have the expected answer issue")
    payload = content["payload"]
    corrected = 0
    for question in payload["questions"]:
        if question.get("type") != "choice":
            continue
        citations = question.get("citations", [])
        if len(citations) != 1:
            raise SystemExit("choice must have exactly one citation")
        citation = citations[0]
        allowed = next((server_citation(item) for item in content["citations"]
                        if server_citation(item)["sourceId"] == citation.get("sourceId")
                        and server_citation(item)["chunkId"] == citation.get("chunkId")), None)
        if allowed is None or any(citation.get(key) != allowed.get(key) for key in
                                  ("sourceId", "sourceVersion", "chunkId", "characterStart",
                                   "characterEnd", "contentHash", "snippet")):
            raise SystemExit("candidate citation differs from immutable server evidence")
        answer = question.get("answer")
        if answer not in ("A", "B", "C", "D"):
            raise SystemExit("choice answer is not A-D")
        index = ord(answer) - ord("A")
        if index >= len(question.get("options", [])):
            raise SystemExit("selected option is missing")
        question["options"][index] = allowed["snippet"]
        corrected += 1
    if corrected == 0:
        raise SystemExit("no choice was corrected")
    confirmed = request(base, path + "/confirm", teacher, {"payload": payload})
    if confirmed["status"] != "confirmed" or not confirmed["lastReview"]["report"]["passed"]:
        raise SystemExit("normal confirmation did not pass quality review")
    published = request(base, path + "/publish", teacher, {})
    student = request(base, "/api/v1/auth/login", body={"username": "student", "password": "demo123"})["token"]
    student_view = request(base, path, student)
    if published["status"] != "published" or student_view["status"] != "published":
        raise SystemExit("published content is not student-visible")
    if any("answer" in item or "explanation" in item for item in student_view["payload"]["questions"]):
        raise SystemExit("student view leaked a teacher answer")
    print(json.dumps({"contentId": args.content_id, "model": content["usage"]["model"],
                      "correctedChoices": corrected, "reviewPassed": True,
                      "teacherStatus": published["status"], "studentStatus": student_view["status"],
                      "studentAnswerLeak": False}))


if __name__ == "__main__":
    main()
