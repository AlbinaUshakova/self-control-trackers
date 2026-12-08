#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
mode="${1:-unsigned}"
if [[ "$mode" != unsigned && "$mode" != signed ]]; then
  echo 'Use: bash scripts/archive-ios.sh unsigned|signed' >&2; exit 1
fi
if [[ "$mode" == signed && ! "${EATLOG_TEAM_ID:-}" =~ ^[A-Z0-9]{10}$ ]]; then
  echo 'Set EATLOG_TEAM_ID to the 10-character Apple Developer team ID. No signing credentials are stored in this project.' >&2; exit 1
fi
npm test
npm run check:app-store
npm run build
npx cap sync ios
mkdir -p artifacts
archive="$PWD/artifacts/EatLog-${mode}.xcarchive"
args=(-project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' -archivePath "$archive")
if [[ "$mode" == unsigned ]]; then
  xcodebuild "${args[@]}" CODE_SIGNING_ALLOWED=NO archive
  echo "Unsigned archive: $archive. This cannot be installed on an iPhone or uploaded to App Store Connect."
else
  xcodebuild "${args[@]}" DEVELOPMENT_TEAM="$EATLOG_TEAM_ID" CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates archive
  echo "Signed archive: $archive. Open in Xcode Organizer, validate, then distribute to App Store Connect."
fi
