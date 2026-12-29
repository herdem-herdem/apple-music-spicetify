#!/usr/bin/env bash
# Apple Music Spicetify installer (macOS / Linux). No sudo needed.
#   ./install.sh                 install with the dark scheme
#   SCHEME=light ./install.sh    install with the light scheme
#   DRY_RUN=1 ./install.sh       only print what would be done
set -euo pipefail

SCHEME="${SCHEME:-dark}"
DRY_RUN="${DRY_RUN:-0}"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/AppleMusic"
FILES=(color.ini user.css theme.js)

die() { printf 'Error: %s\n' "$*" >&2; exit 1; }

run() {
  if [ "$DRY_RUN" = "1" ]; then
    printf '[dry run]'
    printf ' %q' "$@"
    printf '\n'
  else
    "$@"
  fi
}

case "$SCHEME" in
  dark|light) ;;
  *) die "SCHEME must be dark or light" ;;
esac

command -v spicetify >/dev/null 2>&1 ||
  die "spicetify not found. Install it first: https://spicetify.app"

for f in "${FILES[@]}"; do
  [ -f "$SRC/$f" ] || die "missing file: $SRC/$f"
done

USERDATA="$(spicetify path userdata)" || die "'spicetify path userdata' failed"
[ -n "$USERDATA" ] && [ -d "$USERDATA" ] || die "Spicetify folder not found: $USERDATA"
DEST="$USERDATA/Themes/AppleMusic"
OLD="$USERDATA/Themes/Melodia"  # name used by earlier versions

echo "Theme folder: $DEST"
run mkdir -p "$DEST"

# Keep a copy of any file that is about to be replaced by a different one.
BACKUP="$USERDATA/AppleMusic-backup-$(date +%Y%m%d-%H%M%S)"
for f in "${FILES[@]}"; do
  if [ -f "$DEST/$f" ] && ! cmp -s "$SRC/$f" "$DEST/$f"; then
    run mkdir -p "$BACKUP"
    run cp "$DEST/$f" "$BACKUP/$f"
  fi
  run cp "$SRC/$f" "$DEST/$f"
done

run spicetify config current_theme AppleMusic color_scheme "$SCHEME" \
  inject_css 1 replace_colors 1 inject_theme_js 1

if ! run spicetify apply; then
  echo "The files are in place, but 'spicetify apply' failed. Try one of these:" >&2
  echo "  First time using Spicetify:  spicetify backup apply" >&2
  echo "  After a Spotify update:      spicetify restore backup apply" >&2
  exit 1
fi

if [ "$DRY_RUN" = "1" ]; then
  echo "Dry run finished, nothing was changed."
else
  echo "Apple Music Spicetify ($SCHEME) is installed."
fi

if [ -d "$OLD" ]; then
  echo "Note: this theme used to be called Melodia. The old copy was left in place: $OLD"
  echo "You can delete that folder if you no longer need it."
fi
