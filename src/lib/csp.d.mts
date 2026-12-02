export declare const CSP_HASHES_FILE: string;
export declare const CSP_PASS_ENV: string;
export declare function buildCsp(hashes: { scripts: string[]; styles: string[]; styleAttrs?: string[] }): string;
export declare function inlineBlocks(html: string): { scripts: string[]; styles: string[]; styleAttrs: string[] };
