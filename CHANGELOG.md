# Changelog

## Unreleased

- Pin the settled SDK cohort, including `pdf eec7c88`, `ui a7e1001` and `mui dba848d`.
- Build on the Lua-free Ziran host cohort.
- Run the native GUI test without reaching the desktop session bus or Wayland, and keep its screenshots inside the temporary directory it removes.
- Pin `ziran/pdf` and `ziran/print` to exact public commits in the package descriptor.
- Share document proof, paper, preview rotation, navigation and output controls through the workspace library.

- Add the offline Print workspace with editable plain and ruled pages, local draft storage, paper and margin controls, and physical sheet previews.
- Export single pages and folded booklets as PDFs. Require explicit confirmation before sending a job to the default printer.
