#!/bin/zsh

set -u

SCRIPT_DIR="${0:A:h}"
APP_URL="http://localhost:3000/tong-quan"
LOG_FILE="$SCRIPT_DIR/.bostore-dev.log"

cd "$SCRIPT_DIR" || exit 1

if curl -fsS --max-time 2 "$APP_URL" >/dev/null 2>&1; then
  open "$APP_URL"
  exit 0
fi

echo "Đang khởi động Bơ Store..."
npm run dev >"$LOG_FILE" 2>&1 &

attempt=0
while [ "$attempt" -lt 30 ]; do
  if curl -fsS --max-time 2 "$APP_URL" >/dev/null 2>&1; then
    echo "Bơ Store đã sẵn sàng: $APP_URL"
    open "$APP_URL"
    exit 0
  fi

  sleep 1
  attempt=$((attempt + 1))
done

echo "Không thể mở Bơ Store sau 30 giây."
echo "Xem chi tiết tại: $LOG_FILE"
read "?Nhấn Enter để đóng..."
exit 1
