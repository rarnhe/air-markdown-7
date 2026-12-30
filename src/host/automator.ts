declare const ObjC: any, $: any, SERVICE: string;
export function run(input: unknown, parameters: unknown) {
  ObjC.import("Foundation");
  const task = $.NSTask.alloc.init,
    stdin = $.NSPipe.pipe,
    stdout = $.NSPipe.pipe;
  task.launchPath = "/usr/bin/osascript";
  const probe =
    ObjC.unwrap(
      $.NSProcessInfo.processInfo.environment.objectForKey("AIR_MD_PROBE"),
    ) === "1";
  task.arguments = probe
    ? ["-l", "JavaScript", "-", "--probe"]
    : ["-l", "JavaScript", "-"];
  task.currentDirectoryPath =
    $.NSFileManager.defaultManager.currentDirectoryPath;
  task.standardInput = stdin;
  task.standardOutput = stdout;
  task.standardError = $.NSFileHandle.fileHandleWithNullDevice;
  task.launch;
  try {
    stdin.fileHandleForWriting.writeData($(SERVICE).dataUsingEncoding(4));
    stdin.fileHandleForWriting.closeFile;
    const answer = ObjC.unwrap(
      $.NSString.alloc.initWithDataEncoding(
        stdout.fileHandleForReading.availableData,
        4,
      ),
    );
    if (probe && /^http:\/\/127\.0\.0\.1:/.test(answer)) {
      $.NSFileHandle.fileHandleWithStandardOutput.writeData(
        $(answer).dataUsingEncoding(4),
      );
      return input;
    }
    if (answer !== "READY\n") throw Error("START_FAILED");
    return input;
  } catch (e) {
    if (task.running) task.terminate;
    throw e;
  }
}
