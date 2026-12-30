Unicode True
!include "MUI2.nsh"
!include "LogicLib.nsh"
Name "PocketMonitor 0.1.0-alpha.1"
OutFile "../build/PocketMonitor-Setup.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\PocketMonitor"
InstallDirRegKey HKCU "Software\PocketMonitor" "InstallDir"
SetCompressor /SOLID lzma
SetCompressorDictSize 16
!define MUI_ICON "../apps/desktop/assets/logo.ico"
!define MUI_UNICON "../apps/desktop/assets/logo.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\app\PocketMonitor.exe"
!define MUI_LANGDLL_ALLLANGUAGES
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "../LICENSE"
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Farsi"
LangString DesktopLink ${LANG_ENGLISH} "Desktop shortcut"
LangString DesktopLink ${LANG_FARSI} "میانبر دسکتاپ"
LangString StartLink ${LANG_ENGLISH} "Start Menu shortcut"
LangString StartLink ${LANG_FARSI} "میانبر منوی شروع"
LangString Keep ${LANG_ENGLISH} "Also delete local profiles, history, revisions and backups? Server files are kept."
LangString Keep ${LANG_FARSI} "پروفایل‌ها، تاریخچه، نسخه‌ها و پشتیبان‌های محلی هم حذف شوند؟ فایل‌های سرور حفظ می‌شوند."
Function .onInit
 !insertmacro MUI_LANGDLL_DISPLAY
FunctionEnd
Section "PocketMonitor" SEC01
 SectionIn RO
 SetOutPath "$INSTDIR\app"
 File /r "../build/portable/*"
 WriteRegStr HKCU "Software\PocketMonitor" "InstallDir" "$INSTDIR"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PocketMonitor" "DisplayName" "PocketMonitor"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PocketMonitor" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PocketMonitor" "DisplayVersion" "0.1.0-alpha.1"
SectionEnd
Section "$(DesktopLink)"
 CreateShortcut "$DESKTOP\PocketMonitor.lnk" "$INSTDIR\app\PocketMonitor.exe"
SectionEnd
Section "$(StartLink)"
 CreateShortcut "$SMPROGRAMS\PocketMonitor.lnk" "$INSTDIR\app\PocketMonitor.exe"
SectionEnd
Section "Uninstall"
 Delete "$DESKTOP\PocketMonitor.lnk"
 Delete "$SMPROGRAMS\PocketMonitor.lnk"
 !include "../build/uninstall.nsh"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PocketMonitor"
 DeleteRegKey HKCU "Software\PocketMonitor"
 MessageBox MB_YESNO|MB_DEFBUTTON2 "$(Keep)" /SD IDNO IDNO done
 RMDir /r "$APPDATA\PocketMonitor"
 done:
SectionEnd
