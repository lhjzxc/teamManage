import {sqliteTable,text,integer,primaryKey} from 'drizzle-orm/sqlite-core';
export const workspaces=sqliteTable('workspaces',{id:text('id').primaryKey(),data:text('data').notNull(),revision:integer('revision').notNull().default(1)});
export const workspaceChunks=sqliteTable('workspace_chunks',{workspaceId:text('workspace_id').notNull(),token:text('token').notNull(),part:integer('part').notNull(),data:text('data').notNull()},table=>[primaryKey({columns:[table.workspaceId,table.token,table.part]})]);
