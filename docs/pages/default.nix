{ pkgs, root }:
let
  frontend = import ./elm { inherit pkgs; };
  icons = pkgs.fetchurl {
    url = "https://registry.npmjs.org/lucide-static/-/lucide-static-0.468.0.tgz";
    sha256 = "d87c47325f0b2ac3ad2d6f056889da32b8f1216eafe4ed6534bc02786effe8cc";
  };
  ghostty = pkgs.fetchurl {
    url = "https://registry.npmjs.org/ghostty-web/-/ghostty-web-0.4.0.tgz";
    sha256 = "90bf473b6c7f43ab5e52ee98d8295e04fb1c6b07b928e9795489df1e8cb8802e";
  };
  kernel = pkgs.runCommand "fsearch-browser-kernel" {
    nativeBuildInputs = [ pkgs.zig pkgs.bzip2 ];
  } ''
    export ZIG_GLOBAL_CACHE_DIR=$TMPDIR/cache
    tar xf ${pkgs.pcre2.src} --strip-components=1
    cp src/config.h.generic src/config.h
    cp src/pcre2.h.generic src/pcre2.h
    cp src/pcre2_chartables.c.dist src/pcre2_chartables.c
    cp ${./glib.h} glib.h
    cp ${../../src/fsearch_glob.c} fsearch_glob.c
    cp ${../../src/fsearch_glob.h} fsearch_glob.h
    zig cc -target wasm32-wasi -mexec-model=reactor -Oz -s -D_GNU_SOURCE \
      -DHAVE_CONFIG_H -DHAVE_STDINT_H -DHAVE_STDLIB_H -DHAVE_STRING_H -DHAVE_LIMITS_H \
      -DSUPPORT_PCRE2_8 -DPCRE2_STATIC -DPCRE2_CODE_UNIT_WIDTH=8 \
      -Isrc -I. -Wl,-z,stack-size=1048576 -Wl,--max-memory=16777216 \
      -Wl,--export=buffer -Wl,--export=prepare -Wl,--export=matches \
      src/pcre2_{auto_possess,chartables,chkdint,compile,compile_class,context,error,extuni,find_bracket,match,match_data,newline,ord2utf,script_run,string_utils,study,tables,ucd,valid_utf,xclass}.c \
      ${./kernel.c} fsearch_glob.c -o kernel.wasm
    mkdir "$out"
    install -m444 kernel.wasm LICENCE.md "$out/"
  '';
in pkgs.runCommand "fsearch-pages" {
  nativeBuildInputs = with pkgs; [ nodejs pandoc librsvg ];
  PLAYWRIGHT = pkgs.playwright-driver;
  CHROMIUM = "${pkgs.chromium}/bin/chromium";
  FONTCONFIG_FILE = pkgs.makeFontsConf { fontDirectories = [ pkgs.dejavu_fonts ]; };
} ''
  export HOME=$TMPDIR
  mkdir lucide
  tar xf ${icons} -C lucide --strip-components=1
  tar xf ${ghostty}
  mkdir "$out"
  rsvg-convert -w 180 -h 180 ${root}/data/io.github.cboxdoerfer.FSearch.svg > "$out/icon.png"
  node ${./generate.mjs} ${root} ${kernel} "$out" ${frontend}
  node ${./browser.mjs} "$out/README.html" "$out/preview.png"
  ln "$out/README.html" "$out/index.html"
  touch "$out/.nojekyll"
''
