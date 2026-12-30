// Node development dialog helper, executed only by Windows Script Host.
var folder = new ActiveXObject("Shell.Application").BrowseForFolder(
  0,
  "Markdown",
  1,
);
if (folder) WScript.StdOut.Write(folder.Self.Path);
