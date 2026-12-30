import type { FilePort } from "../port/file-port.ts";
import type { DialogPort } from "../port/dialog-port.ts";
declare const ActiveXObject: any;
export function createActiveXFilePort(probe: boolean): FilePort & DialogPort {
  function com(name: string) {
    return new ActiveXObject(name);
  }
  const shell = com("WScript.Shell"),
    fs = com("Scripting.FileSystemObject");
  function createAndRead(dir: string, name: string, text: string) {
    if (fs.GetFolder(dir).Attributes & 1024) throw Error();
    const path = fs.BuildPath(dir, name);
    const stream = com("ADODB.Stream");
    stream.Type = 2;
    stream.Charset = "utf-8";
    stream.Open();
    try {
      stream.WriteText(text);
      stream.Position = 0;
      stream.Type = 1;
      stream.Position = 3;
      const bytes = stream.Read();
      stream.Position = 0;
      stream.SetEOS();
      stream.Write(bytes);
      stream.SaveToFile(path, 1);
      stream.LoadFromFile(path);
      stream.Position = 0;
      stream.Type = 2;
      stream.Charset = "utf-8";
      return String(stream.ReadText());
    } finally {
      stream.Close();
    }
  }
  function pick() {
    if (probe) return String(shell.CurrentDirectory);
    const folder = com("Shell.Application").BrowseForFolder(0, "Markdown", 1);
    return folder ? String(folder.Self.Path) : "";
  }
  return { pick, createAndRead };
}
