// A small example mod that uses every kind of setting Windhawk supports.
export default String.raw`// ==WindhawkMod==
// @id              taskbar-clock-example
// @name            Taskbar Clock Example
// @name:de-DE      Taskleistenuhr-Beispiel
// @description     Shows how a mod's readme and settings look in Windhawk
// @description:de-DE  Zeigt, wie die Beschreibung und die Einstellungen eines Mods in Windhawk aussehen
// @version         1.2.0
// @author          Example Author
// @github          https://github.com/example
// @twitter         https://twitter.com/example
// @homepage        https://example.com/
// @include         explorer.exe
// @exclude         notepad.exe
// @architecture    x86-64
// @compilerOptions -lole32 -loleaut32
// @license         MIT
// ==/WindhawkMod==

// ==WindhawkModReadme==
/*
# Taskbar Clock Example

Customize the **taskbar clock**: its format, font and colors.

## Features

- Custom time and date format
- Custom font and size
- Per-monitor overrides

| Token | Meaning |
|-------|---------|
| ` + "`%H`" + ` | Hours (00-23) |
| ` + "`%M`" + ` | Minutes |

> **Note:** restart Explorer after changing the font.

` + "```cpp\nWh_GetStringSetting(L\"timeFormat\");\n```" + `
*/
// ==/WindhawkModReadme==

// ==WindhawkModSettings==
/*
- timeFormat: "%H:%M"
  $name: Time format
  $name:de-DE: Zeitformat
  $description: The format of the time, e.g. %H:%M:%S
  $description:de-DE: Das Format der Uhrzeit, z. B. %H:%M:%S
- showSeconds: false
  $name: Show seconds
  $name:de-DE: Sekunden anzeigen
- fontSize: 12
  $name: Font size
  $description: In points, 0 to use the default size
- theme: auto
  $name: Theme
  $options:
  - auto: Follow Windows
  - dark: Dark
  - light: Light
  $options:de-DE:
  - auto: Wie Windows
  - dark: Dunkel
  - light: Hell
- font:
  - family: Segoe UI
    $name: Font family
  - bold: false
    $name: Bold
  - color: "#FFFFFF"
    $name: Color
    $description: |
      A color in #RRGGBB format.
      Leave empty to use the theme color.
  $name: Font
  $description: The font used for the clock text
- excludedApps: [notepad.exe, mspaint.exe]
  $name: Excluded programs
  $description: The clock is not changed while these programs are in the foreground
- monitors:
  - - index: 1
      $name: Monitor number
    - format: "%H:%M"
      $name: Time format
    - position: right
      $name: Position
      $options:
      - left: Left
      - center: Center
      - right: Right
  $name: Per-monitor overrides
*/
// ==/WindhawkModSettings==

#include <windhawk_utils.h>

struct {
    WindhawkUtils::StringSetting timeFormat;
    bool showSeconds;
    int fontSize;
} g_settings;

void LoadSettings() {
    g_settings.timeFormat = WindhawkUtils::StringSetting::make(L"timeFormat");
    g_settings.showSeconds = Wh_GetIntSetting(L"showSeconds");
    g_settings.fontSize = Wh_GetIntSetting(L"fontSize");
}

BOOL Wh_ModInit() {
    Wh_Log(L"Init");
    LoadSettings();
    return TRUE;
}

void Wh_ModSettingsChanged() {
    LoadSettings();
}
`;
