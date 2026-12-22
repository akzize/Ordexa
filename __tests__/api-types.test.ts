import { describe, expectTypeOf, it } from 'vitest';
import type { ApiAnswer, ApiSchema } from '@/lib/api';

// These run when the code is type-checked (bunx tsc, bun run build). If the
// generated types change shape, a helper can silently become `never`, which
// type-checks everywhere it is used. These catch that.
describe('the generated API types', () => {
  it('names the schemas of the resources', () => {
    expectTypeOf<ApiSchema<'TaskResource'>['key']>().toEqualTypeOf<string>();
    expectTypeOf<ApiSchema<'WorkspaceResource'>['role']>().toEqualTypeOf<'owner' | 'member'>();
  });

  it('reads the answer of an endpoint without a named schema', () => {
    type Accounts = ApiAnswer<'/workspaces/{workspace}/github', 'get'>;
    expectTypeOf<Accounts>().not.toBeNever();
    expectTypeOf<Accounts['data'][number]['repositories'][number]['project_id']>().toEqualTypeOf<number | null>();

    expectTypeOf<ApiAnswer<'/auth', 'get'>['data']>().toEqualTypeOf<('github' | 'google')[]>();
  });

  it('reads the answer of an endpoint that creates something', () => {
    type Created = ApiAnswer<'/workspaces/{workspace}/invitations', 'post'>;
    expectTypeOf<Created>().not.toBeNever();
    expectTypeOf<Created['url']>().toEqualTypeOf<string>();
  });
});
