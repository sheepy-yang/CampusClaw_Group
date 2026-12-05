#!/usr/bin/env python3
"""Bounded real-model demo teacher workflow; prints IDs and review status only."""

import argparse
import json
import time
import urllib.error
import urllib.request
import uuid

BASE = "http://127.0.0.1:18088"


def call(path, token=None, body=None, headers=None):
    request = urllib.request.Request(
        BASE + path,
        data=None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json", **({"Authorization": "Bearer " + token} if token else {}), **(headers or {})},
        method="GET" if body is None else "POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        try:
            detail = json.load(error)
            code = detail.get("error", {}).get("code", "unknown")
        except (ValueError, TypeError):
            code = "unknown"
        raise RuntimeError(f"{path}: HTTP {error.code}, code {code}") from None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--existing-lesson")
    parser.add_argument("--existing-preview")
    parser.add_argument("--existing-proposition")
    parser.add_argument("--existing-simulation")
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    teacher = call("/api/v1/auth/login", body={"username": "teacher", "password": "demo123"})["token"]
    student = call("/api/v1/auth/login", body={"username": "student", "password": "demo123"})["token"]
    base = {"materialId": "mat-1", "topic": "高斯消元"}
    items = (
        ("lesson", "/api/v1/skills/lesson-plan", {**base, "durationMinutes": 45, "objectives": ["理解高斯消元的等价变换条件"]}),
        ("preview", "/api/v1/skills/preview-sheet", {**base, "count": 3}),
        ("proposition", "/api/v1/skills/proposition", {**base, "count": 2, "exerciseTypes": ["choice", "short_answer"], "difficulty": "medium"}),
    )
    ids = {"lesson": args.existing_lesson, "preview": args.existing_preview,
           "proposition": args.existing_proposition}
    for name, endpoint, payload in items:
        if ids[name]:
            current = call("/api/v1/contents/" + ids[name], teacher)
            expected = "confirmed" if name == "lesson" else "published"
            if current["status"] != expected:
                raise RuntimeError(f"existing {name} has status {current['status']}")
            continue
        result = call(endpoint, teacher, {**payload, "idempotencyKey": f"live-{name}-{uuid.uuid4().hex}"})
        content_id = result["contentId"]
        content = call("/api/v1/contents/" + content_id, teacher)
        review = content["lastReview"]["report"]
        issues = [issue["code"] for issue in (review.get("issues") or [])]
        print(json.dumps({"skill": name, "contentId": content_id, "model": content.get("usage", {}).get("model"),
                          "status": content["status"], "reviewPassed": review["passed"], "issueCodes": issues}))
        if not review["passed"]:
            raise RuntimeError(f"{name} failed independent review")
        confirmed = call(f"/api/v1/contents/{content_id}/confirm", teacher, {})
        if confirmed["status"] != "confirmed":
            raise RuntimeError(f"{name} did not confirm")
        if name != "lesson":
            published = call(f"/api/v1/contents/{content_id}/publish", teacher, {})
            visible = call(f"/api/v1/contents/{content_id}", student)
            if published["status"] != "published" or visible["status"] != "published":
                raise RuntimeError(f"{name} not student visible")
            if name == "proposition" and any("answer" in q or "explanation" in q for q in visible["payload"]["questions"]):
                raise RuntimeError("student answer leak")
        ids[name] = content_id
    if args.verify_only:
        if not all(ids.values()) or not args.existing_simulation:
            raise RuntimeError("verify-only requires all four existing content IDs")
        for name, content_id in {**ids, "virtual": args.existing_simulation}.items():
            content = call("/api/v1/contents/" + content_id, teacher)
            expected = "published" if name in ("preview", "proposition") else "confirmed"
            if content["status"] != expected:
                raise RuntimeError(f"{name} lost its confirmed/published status")
            if name in ("preview", "proposition"):
                visible = call("/api/v1/contents/" + content_id, student)
                if visible["status"] != "published":
                    raise RuntimeError(f"student cannot read {name}")
            details = {"skill": name, "contentId": content_id, "durableStatus": content["status"]}
            if name == "virtual":
                payload = content.get("payload") or {}
                report = payload.get("drillReport") or {}
                details["reportModel"] = report.get("model")
                details["dialogueCount"] = len(report.get("dialogue") or [])
                details["riskCount"] = len(report.get("risks") or [])
                details["suggestionCount"] = len(report.get("suggestions") or [])
                if not report.get("model") or not all(details[key] for key in ("dialogueCount", "riskCount", "suggestionCount")):
                    raise RuntimeError("persisted virtual report is incomplete")
            print(json.dumps(details))
        return
    task = call("/api/v1/skills/virtual-classroom", teacher,
                {"lessonPlanId": ids["lesson"], "objective": "检查等价变换条件", "rounds": 3},
                {"Idempotency-Key": f"live-virtual-{uuid.uuid4().hex}"})
    for _ in range(40):
        time.sleep(1)
        status = call("/api/v1/tasks/" + task["id"], teacher)["status"]
        if status in ("pending_confirmation", "failed"):
            break
    if status != "pending_confirmation":
        raise RuntimeError(f"virtual classroom status {status}")
    simulation = call("/api/v1/contents/" + task["objectId"], teacher)
    drill = simulation.get("payload", {}).get("drillReport") or {}
    if not drill.get("model") or not all(drill.get(key) for key in ("dialogue", "risks", "suggestions")):
        raise RuntimeError("virtual model report is incomplete")
    confirmed = call("/api/v1/contents/" + task["objectId"] + "/confirm", teacher, {})
    if confirmed["status"] != "confirmed":
        raise RuntimeError("virtual classroom did not confirm")
    print(json.dumps({"skill": "virtual", "taskId": task["id"], "contentId": task["objectId"],
                      "model": drill["model"], "dialogueCount": len(drill["dialogue"]),
                      "riskCount": len(drill["risks"]), "suggestionCount": len(drill["suggestions"]), "taskStatus": status,
                      "contentStatus": confirmed["status"]}))
    print(json.dumps({"durabilityRecheckIds": [*ids.values(), task["objectId"]]}))


if __name__ == "__main__":
    main()
