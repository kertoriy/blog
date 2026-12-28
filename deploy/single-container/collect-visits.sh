#!/bin/sh
# Vercount 的 GET 只读累计值。每小时保留第一个成功样本，重启不会重置当日基线。
set -u
host=${BLOG_DOMAIN:-kertoriy.cn}
directory=${1:-/data/metrics}
history=$directory/visits.json
endpoint="https://events.vercount.one/api/v2/log?url=https://$host/"

collect() {
  mkdir -p "$directory" || return 1
  previous=/dev/null
  if [ -f "$history" ]; then
    previous=$history
    now=$(date +%s)
    if jq -e --arg host "$host" --argjson hour "$((now - now % 3600))" \
        '.host == $host and .samples[-1].at >= $hour' "$history" >/dev/null; then
      return 0
    fi
  fi

  response=$(wget -q -T 15 -O - "$endpoint") || return 1
  # 同目录原子替换，失败时继续提供上次的完整历史。只保留 32 天和图表所需字段。
  tmp=$(mktemp "$directory/.visits.XXXXXX") || return 1
  if printf '%s' "$response" | jq -ces --slurpfile old "$previous" --arg host "$host" --argjson at "$(date +%s)" '
    def valid: type == "number" and . >= 0 and . <= 9007199254740991 and floor == .;
    select(length == 1) | .[0] | select(.status == "success") | .data
    | select((.site_pv | valid) and (.site_uv | valid))
    | {at: $at, views: .site_pv, visitors: .site_uv} as $point
    | (if $old[0].host == $host then $old[0].samples else [] end)
    | map(select(.at >= $at - 32 * 86400))
    | {host: $host, samples: (. + [$point])}
  ' > "$tmp" && mv "$tmp" "$history"; then
    return 0
  fi
  unlink "$tmp"
  return 1
}

while :; do
  retry=0
  if ! collect; then
    echo 'Vercount snapshot unavailable, retrying within a minute' >&2
    retry=1
  fi
  # 每次以实际时间对齐下一个整点，网络耗时和重试都不会导致定时漂移。
  delay=$((3600 - $(date +%s) % 3600))
  if [ "$retry" = 1 ] && [ "$delay" -gt 60 ]; then delay=60; fi
  sleep "$delay"
done
