#!/bin/bash
# Install a fresh build of Out Past Focus over the installed (lockadmin-owned) app.
#
# khalid (standard account) can't write /Applications, and lockadmin can't read
# /Users/khalid, so the build is staged in /Users/Shared and lockadmin installs it.
#
#   1) as khalid:    bash "/Users/khalid/Desktop/Out past/scripts/deploy-local.sh"
#   2) as lockadmin: bash /Users/Shared/outpast-deploy/install.sh
#   3) open the app from the Dock (lockadmin's shell can't launch GUI apps)
#
# Build first with:  npm run build
# This does NOT touch the porn / network block daemons.
set -e
SRC="/Users/khalid/Desktop/Out past/release/mac-arm64/Out Past Focus.app"
STAGE="/Users/Shared/outpast-deploy"

[ -d "$SRC" ] || { echo "No build at $SRC — run: npm run build"; exit 1; }

rm -rf "$STAGE"; mkdir -p "$STAGE"
cp -R "$SRC" "$STAGE/"

cat > "$STAGE/install.sh" <<'IEOF'
#!/bin/bash
set -e
APP="/Applications/Out Past Focus.app"
NEW="/Users/Shared/outpast-deploy/Out Past Focus.app"
rm -rf "$APP" 2>/dev/null || true
pkill -f "Out Past Focus" 2>/dev/null || true
sleep 1
cp -R "$NEW" "$APP"
echo "deployed: $APP  — now open it from the Dock"
IEOF

chmod -R a+rX "$STAGE"
echo "Staged. Now run as lockadmin:"
echo "  bash /Users/Shared/outpast-deploy/install.sh"
