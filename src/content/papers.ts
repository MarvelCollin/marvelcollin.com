import type { Paper } from '../types/content';

export const PAPERS: Paper[] = [
  {
    slug: 'quantization-explainability-sentiment',
    question: 'Does a compressed model still explain itself?',
    title: 'Quantization Effects on Explainability in Indonesian Transformer-Based Sentiment Analysis',
    year: '2026',
    authors: ['Helena Aurelia Sanjaya', 'Marvel Collin', 'Bertrand Geraldo Tjahyadi', 'Prof. Derwin Suhartono'],
    summary: 'Quantization makes a model smaller and faster. We tested whether an Indonesian sentiment model still gives the same reasons for its answers afterwards, across several seeds, explanation methods and the NusaX benchmark. Published in Procedia Computer Science (ICCSCI 2026).',
    url: 'https://www.sciencedirect.com/science/article/pii/S1877050926029649',
    repo: 'https://github.com/Wenfuuu/model-quantization-sentiment-analysis',
    tags: ['NLP', 'Quantization', 'Sentiment Analysis', 'XAI', 'ICCSCI'],
    photos: [
      { src: '/shots/paper-quantization-team.jpg', alt: 'The authors with their supervisor and the published paper' },
      { src: '/shots/paper-quantization-article.jpg', alt: 'The paper on ScienceDirect' },
    ],
  },
  {
    slug: 'distillation-quantization-competitive-programming',
    question: 'How few bits can a small coding model live on?',
    title: 'Efficient Reasoning for Competitive Programming: Precision Limits of Knowledge Distillation and Post-Training Quantization of Large Language Models',
    year: '2026',
    authors: ['Marvel Collin', 'Bertrand Geraldo Tjahyadi', 'Helena Aurelia Sanjaya', 'Prof. Derwin Suhartono'],
    summary: 'We taught a 1.5B model to solve LeetCode problems by learning from a 7B teacher, then compressed it. What it learned survives at 8 bits and is lost at 4, and measurements of the weights explain why. Under review at IEEE Access.',
    repo: 'https://github.com/MarvelCollin/knowledge-distillation-quantization',
    tags: ['LLM', 'Knowledge Distillation', 'Quantization', 'Reasoning', 'IEEE Access'],
  },
];
  