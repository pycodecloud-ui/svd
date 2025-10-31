declare module 'better-sqlite3' {
 interface Options {
 readonly: boolean;
 fileMustExist?: boolean;
 timeout?: number;
 }

 namespace Database {
 export interface IStatement {
 run(...args: any[]): any;
 get(...args: any[]): any;
 all(...args: any[]): any[];
 }
 export interface IDatabase {
 prepare(sql: string): IStatement;
 exec(sql: string): any;
 close(): void;
 pragma(p: string, o?: any): any;
 }
 }

 // Provide a constructor signature so `new Database(...)` is valid
 interface DatabaseConstructor {
 new (filename: string, options?: Partial<Options>): Database.IDatabase;
 }

 const Database: DatabaseConstructor;
 export = Database;
}
