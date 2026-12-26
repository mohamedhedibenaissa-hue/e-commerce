import { createOrder } from './handler.ts';

Deno.serve(req => createOrder(req, key => Deno.env.get(key)));
