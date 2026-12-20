{
  description = "Verify the published FSearch demo against its source";
  inputs.source.url = "github:pmarreck/fsearch/e6d6cf1b5246a77116f1d597db1777d8f74de399";
  outputs = { self, source }:
    let
      pkgs = source.inputs.nixpkgs.legacyPackages.x86_64-linux;
      page = source.packages.x86_64-linux.pages;
    in {
      checks.x86_64-linux.published = pkgs.runCommand "verified-fsearch-pages" {} ''
        for file in .nojekyll README.html index.html icon.png preview.png; do
          cmp "${self}/$file" "${page}/$file"
        done
        touch "$out"
      '';
    };
}
