#! /bin/sh
set -eu

export AWS_ACCESS_KEY_ID="$OC_STORAGE_ACCESS_KEY"
export AWS_SECRET_ACCESS_KEY="$OC_STORAGE_SECRET_KEY"
export AWS_DEFAULT_REGION="$OC_STORAGE_REGION"

READY_RETRY_LIMIT=30
READY_RETRY_DELAY_SECONDS=1

attempt=0
until aws --endpoint-url "$OC_STORAGE_ENDPOINT" s3api list-buckets >/dev/null 2>&1; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge "$READY_RETRY_LIMIT" ]; then
    echo "Storage did not become ready" >&2
    exit 1
  fi
  sleep "$READY_RETRY_DELAY_SECONDS"
done

if ! aws --endpoint-url "$OC_STORAGE_ENDPOINT" s3api head-bucket --bucket "$OC_STORAGE_BUCKET" >/dev/null 2>&1; then
  aws --endpoint-url "$OC_STORAGE_ENDPOINT" s3api create-bucket --bucket "$OC_STORAGE_BUCKET"
fi

PUBLIC_READ_POLICY=$(cat <<POLICY
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {"AWS": ["*"]},
      "Action": ["s3:GetObject"],
      "Resource": ["arn:aws:s3:::${OC_STORAGE_BUCKET}/*"]
    }
  ]
}
POLICY
)

aws --endpoint-url "$OC_STORAGE_ENDPOINT" s3api put-bucket-policy \
  --bucket "$OC_STORAGE_BUCKET" --policy "$PUBLIC_READ_POLICY"
