import { requestWithdrawal } from './handler.ts';

Deno.serve(req => requestWithdrawal(req, key => Deno.env.get(key)));
