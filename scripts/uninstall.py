from pathlib import Path
base=Path("build/portable")
with open("build/uninstall.nsh","w",encoding="utf-8") as file:
    for p in sorted(base.rglob("*"),key=lambda x:-len(x.parts)):
        name=str(p.relative_to(base)).replace("/",chr(92)).replace("$","$$")
        verb="RMDir" if p.is_dir() else "Delete"
        print(verb+' "$INSTDIR\\app\\'+name+'"',file=file)
    print('RMDir "$INSTDIR\\app"',file=file)
