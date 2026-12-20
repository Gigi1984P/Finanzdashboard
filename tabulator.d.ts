declare module 'tabulator-tables' {
  export class TabulatorFull {
    constructor(element: HTMLElement | string, options?: any);
    addRow(data: any, top?: boolean): void;
    replaceData(data: any[]): void;
    download(type: string, filename: string, options?: any): void;
    getRowData(): any[];
    on(event: string, callback: (...args: any[]) => void): void;
  }
}
