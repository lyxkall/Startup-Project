// Requests that change a project must carry its secret edit key.
export function createGuard(store) {
  return {
    preHandler: async (req, reply) => {
      req.project = store.byKey(req.headers['x-edit-key'] ?? '');
      if (!req.project) return reply.code(401).send({ error: 'bad_key' });
    },
  };
}
