import json
import sys
from datetime import datetime
from typing import Any, Dict, List

try:
    import requests
except ImportError:
    raise SystemExit(
        "The requests library is required. Install it with: pip install requests"
    )

API_URL = "http://4.224.186.213/evaluation-service/notifications"

PRIORITY_WEIGHTS = {
    "Placement": 100,
    "Result": 50,
    "Event": 10,
}


def parse_notification(notification: Dict[str, Any]) -> Dict[str, Any]:
    created_at = (
        notification.get("createdAt")
        or notification.get("created_at")
        or notification.get("Timestamp")
        or notification.get("timestamp")
    )
    try:
        created_at_dt = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
    except Exception:
        created_at_dt = datetime.min

    priority = (
        notification.get("notificationType")
        or notification.get("type")
        or notification.get("Type")
    )
    weight = PRIORITY_WEIGHTS.get(priority, 0)

    return {
        "notification": notification,
        "weight": weight,
        "created_at": created_at_dt,
    }


def fetch_notifications(api_url: str) -> List[Dict[str, Any]]:
    response = requests.get(api_url, timeout=15)
    response.raise_for_status()
    data = response.json()

    if isinstance(data, dict) and "notifications" in data:
        return data["notifications"]

    if isinstance(data, list):
        return data

    raise ValueError("Unexpected API response format")


def top_notifications(notifications: List[Dict[str, Any]], limit: int = 10) -> List[Dict[str, Any]]:
    parsed = [parse_notification(n) for n in notifications]
    parsed.sort(
        key=lambda item: (item["weight"], item["created_at"]),
        reverse=True,
    )
    return [item["notification"] for item in parsed[:limit]]


def print_notifications(notifications: List[Dict[str, Any]]) -> None:
    print(json.dumps(notifications, indent=2, default=str))


def main() -> None:
    api_url = API_URL
    if len(sys.argv) > 1:
        api_url = sys.argv[1]

    notifications = fetch_notifications(api_url)
    top_list = top_notifications(notifications, limit=10)
    print_notifications(top_list)


if __name__ == "__main__":
    main()
