#!/bin/sh
set -eu
cd /app
node deploy/bootstrap.cjs
# The application server has no use for first-run credentials.
unset ADMIN_EMAIL ADMIN_PASSWORD
exec "$@"
