// Registration-free COM identity and manifest template from faci-not-fancy.
export type WshArch = 'amd64' | 'x86';

export const WSH_HTTP_CLSID = '{7A4C2E91-5B8D-4F13-9C24-6E8A1D3F5B02}';
export const WSH_HTTP_PROGID = 'WshHttpServer.Server';

export function buildWshHttpManifest(arch: WshArch): string {
 return [
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
  '<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">',
  '  <assemblyIdentity',
  '    type="win32"',
  '    name="WshHttpServer"',
  '    version="1.0.0.0"',
  '    processorArchitecture="' + arch + '" />',
  '  <file name="WshHttpServer.dll">',
  '    <comClass',
  '      clsid="' + WSH_HTTP_CLSID + '"',
  '      threadingModel="Both"',
  '      progid="' + WSH_HTTP_PROGID + '"',
  '      description="WSH Loopback HTTP Server" />',
  '  </file>',
  '</assembly>',
  ''
 ].join('\r\n');
}

