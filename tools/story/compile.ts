import fs from 'node:fs';
import path from 'node:path';
import { Compiler, CompilerOptions } from 'inkjs/compiler/Compiler';
import type { IFileHandler } from 'inkjs/compiler/IFileHandler';

export interface InkCompileResult {
  json: string | null;
  errors: string[];
  warnings: string[];
  authorMessages: string[];
  /** 参与编译的全部 .ink 文件（供 watch 使用） */
  files: string[];
}

/** 编译入口 .ink（相对路径的 INCLUDE 以入口所在目录为根） */
export function compileInk(entry: string): InkCompileResult {
  const root = path.dirname(entry);
  const files = new Set<string>([entry]);
  const fileHandler: IFileHandler = {
    ResolveInkFilename: (filename: string) => path.resolve(root, filename),
    LoadInkFileContents: (filename: string) => {
      files.add(filename);
      return fs.readFileSync(filename, 'utf8');
    },
  };
  const errors: string[] = [];
  const warnings: string[] = [];
  const authorMessages: string[] = [];
  const options = new CompilerOptions(entry, [], false, (message: string, type: number) => {
    // ErrorType: 0 = Author, 1 = Warning, 2 = Error
    if (type === 2) errors.push(message);
    else if (type === 1) warnings.push(message);
    else authorMessages.push(message);
  }, fileHandler);
  const compiler = new Compiler(fs.readFileSync(entry, 'utf8'), options);
  let json: string | null = null;
  try {
    const story = compiler.Compile();
    if (story && errors.length === 0) json = story.ToJson() ?? null;
  } catch (e) {
    if (errors.length === 0) errors.push(String(e));
  }
  return { json, errors, warnings, authorMessages, files: [...files] };
}
