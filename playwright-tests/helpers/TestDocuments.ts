import path from 'path';

// The full path of a file in playwright-tests/documents, for uploading in a test. It is found from this file, not the
// current folder, so it works wherever the command is run from.
export function testDocument(fileName: string): string {
  return path.resolve(__dirname, '..', 'documents', fileName);
}
