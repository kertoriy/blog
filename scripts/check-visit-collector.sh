#!/bin/sh
# 不访问网络，使用固定时钟和模拟的只读请求测试一次完整的采集循环。
set -eu
collector="$(dirname "$0")/../deploy/single-container/collect-visits.sh"
tmpdir=$(mktemp -d)
trap 'rm -r "$tmpdir"' EXIT
file=$tmpdir/visits.json
point=1800000000
BLOG_DOMAIN=blog.example.com
ok='{"status":"success","data":{"site_pv":8,"site_uv":2,"page_pv":4}}'

sample() (
  clock=$1
  payload=$2
  expected_delay=$3
  date() { printf '%s' "$clock"; }
  wget() {
    [ "$*" = "-q -T 15 -O - https://events.vercount.one/api/v2/log?url=https://$BLOG_DOMAIN/" ] || return 1
    [ "$payload" != offline ] || return 1
    printf '%s' "$payload"
  }
  sleep() {
    [ "$1" = "$expected_delay" ] || exit 1
    exit 0
  }
  set -- "$tmpdir"
  . "$collector"
)

sample "$point" "$ok" 3600
jq -e --arg host "$BLOG_DOMAIN" --argjson at "$point" \
  '. == {host:$host, samples:[{at:$at, views:8, visitors:2}]}' "$file" >/dev/null
cp "$file" "$tmpdir/good"
sample "$((point + 59))" offline 3541
for payload in offline '{"status":"success","data":{"site_pv":-1,"site_uv":7}}' \
  '{"status":"error","data":{"site_pv":0,"site_uv":0}}' '{}' 'malformed'; do
  sample "$((point + 3600))" "$payload" 60 2>/dev/null
  cmp "$file" "$tmpdir/good"
done
sample "$((point + 7193))" offline 7 2>/dev/null
sample "$((point + 7200))" "$ok" 3600
jq -e --argjson at "$point" '(.samples | map(.at)) == [$at, $at+7200]' "$file" >/dev/null
sample "$((point + 32 * 86400 + 3600))" "$ok" 3600
jq -e --argjson at "$point" '(.samples | map(.at)) == [$at+7200, $at+32*86400+3600]' "$file" >/dev/null
BLOG_DOMAIN=other.example.com
sample "$((point + 32 * 86400 + 3601))" "$ok" 3599
jq -e --arg host "$BLOG_DOMAIN" '.host == $host and (.samples | length) == 1' "$file" >/dev/null
echo '整点采集、重启去重、失败重试、历史保留与站点隔离检查通过。'
