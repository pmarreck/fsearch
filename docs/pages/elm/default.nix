{ pkgs }:
let
  inherit (pkgs.elmPackages) elm elm-format elm-test-rs elm-review;
in
pkgs.stdenvNoCC.mkDerivation {
  name = "fsearch-demo";
  src = pkgs.lib.fileset.toSource {
    root = ./.;
    fileset = pkgs.lib.fileset.unions [ ./elm.json ./src ./tests ./review/elm.json ./review/src ];
  };
  nativeBuildInputs = [ elm elm-format elm-test-rs elm-review pkgs.nodejs ];
  buildPhase = import ./nix/elm-home.nix {
    inherit pkgs elm;
    projects = [
      { elmJson = ./elm.json; sources = import ./elm-srcs.nix; }
      { elmJson = ./review/elm.json; sources = import ./review/elm-srcs.nix; }
    ];
    extraSources = [ (import ./nix/test-runner-srcs.nix) ];
  } + ''
    export HOME="$TMPDIR" GHCRTS=-N2 RAYON_NUM_THREADS=2
    elm-format --validate src tests review/src
    elm make src/Main.elm --optimize --output=demo.js
    elm-test-rs --workers 2 --offline --compiler "$(command -v elm)"
    elm-review --offline --compiler "$(command -v elm)"
  '';
  installPhase = "install -Dm444 demo.js $out/demo.js";
}
