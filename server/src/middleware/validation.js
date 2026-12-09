import { z } from 'zod';

export default function validate(schema) {
    return (req, res, next) => {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            // fields: { username: ['...'], email: ['...'] } so the form can show each error under its field
            return res.status(400).json({
                error: 'Validation failed',
                fields: z.flattenError(result.error).fieldErrors,
            });
        }
        req.body = result.data;
        next();
    };
}
