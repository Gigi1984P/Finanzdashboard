declare module 'tabulator-tables' {
  export class TabulatorFull {
    constructor(element: HTMLElement | string, options?: any);
    addRow(data: any, top?: boolean): void;
    replaceData(data: any[]): void;
    download(type: string, filename: string, options?: any): void;
    getRowData(): any[];
  }
  export { TabulatorFull as Tabulator };
}
declare module 'tabulator-tables/dist/css/tabulator.min.css';
