import { COMPATIBLE_MODEL_CATALOGUE, GENERIC_REASONING_LADDER, PLAIN_ATTEMPTS } from './compatibleBody.mjs';
import { DEFAULT_OPENAI_MODEL } from './openai.mjs';

// shared/ai/custom.mjs
// Any other OpenAI-compatible endpoint (a relay, a local server, a provider without an adapter).
// It claims no host: inference falls back to it. Nothing is known about the endpoint, so
// segmentation walks the generic ladder in REASONING_SUPPRESSION_ATTEMPTS and the other asks send
// no reasoning parameter at all.

// 主题生成默认不带任何推理参数（线上格式尽量小）；这个开关让未命名网关也能先关掉思考。
const nothinkFirst = typeof process !== 'undefined' && process.env?.OPENAI_API_NOTHINK === '1';

/** @type {import('./providerRegistry.mjs').AiAdapter} */
export const customAdapter = {
    id: 'custom',
    label: '',
    protocol: 'openai',
    hosts: [],
    endpoints: [{ id: 'default', baseUrl: '' }],
    // Some relays forward OpenAI's own models, so a blank model means OpenAI's default here too.
    defaultModel: DEFAULT_OPENAI_MODEL,
    temperature: { min: 0, max: 2 },
    stream: true,
    // 未命名的网关缺省可能按流式回（New API 系就这样），非流式请求要明说。默认不改变线上格式：
    // 只有 OPENAI_API_SEND_STREAM_FALSE=1 时才补这个字段（见 docs/lx-source-bridge.md）。
    sendsStreamFalse: typeof process !== 'undefined' && process.env?.OPENAI_API_SEND_STREAM_FALSE === '1',
    tokenField: 'max_tokens',
    attempts(task) {
        if (task === 'segmentation') return GENERIC_REASONING_LADDER;
        // 未命名网关后面可能是个思考型模型，而它前面又常有一层十几秒的代理超时：OPENAI_API_NOTHINK=1
        // 时主题生成也走抑制阶梯，先试关掉思考（被拒就交给 attemptRunner 走到下一级）。
        return nothinkFirst ? GENERIC_REASONING_LADDER : PLAIN_ATTEMPTS;
    },
    responseFormat: () => ({ type: 'json_object' }),
    models: COMPATIBLE_MODEL_CATALOGUE,
};
