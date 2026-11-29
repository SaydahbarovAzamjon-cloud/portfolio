import { ArticleCategory } from '../libs/enums/article.enum';

/**
 * The first journal articles, one per category. Every fact comes from the CV and the project repos.
 * Korean: title and excerpt; the body falls back to English until a Korean version is written.
 */
export interface SeedArticle {
  slug: string;
  category: ArticleCategory;
  featured: boolean;
  tags: string[];
  /** Days before today, so the four don't share one date. */
  daysAgo: number;
  title: { en: string; ko: string };
  excerpt: { en: string; ko: string };
  content: { en: string };
}

export const SEED_ARTICLES: SeedArticle[] = [
  {
    slug: 'how-i-built-fixora',
    category: ArticleCategory.DEVELOPMENT,
    featured: true,
    tags: ['Next.js', 'NestJS', 'GraphQL', 'MongoDB', 'Gemini API'],
    daysAgo: 1,
    title: {
      en: 'How I Built Fixora: From Idea to a Live Product',
      ko: 'Fixora 개발기: 아이디어에서 실제 서비스까지',
    },
    excerpt: {
      en: 'Building an Apple repair marketplace for Korea on my own: the data model, the booking lifecycle, AI-assisted matching and what I would do differently.',
      ko: '한국 시장을 위한 Apple 기기 수리 마켓플레이스를 혼자 만든 과정: 데이터 모델, 예약 흐름, AI 기반 매칭, 그리고 다시 한다면 바꿀 점.',
    },
    content: {
      en: `Fixora is an Apple device repair marketplace for Korea. Customers describe a problem with an iPhone, MacBook, iPad or Apple Watch, find a technician nearby and follow the repair until it is done. I built it alone: architecture, UI, backend, AI integration and the production server.

## Start from the booking

The first decision that paid off was to treat the **booking** as the centre of the system. Everything else hangs off it: the user, the device, the payment (deposit and settlement), the review, the chat messages and the notifications. A booking moves through one clear lifecycle:

Pending → Accepted → In Progress → Completed / Cancelled

With that lifecycle written down first, every screen and every API had a simple question to answer: *which state is this booking in, and who is allowed to move it?*

## Three roles, one codebase

Fixora has customers, technicians and admins, with role-based access control on every GraphQL resolver. The frontend is Next.js and TypeScript; the backend is NestJS with GraphQL and MongoDB.

## AI that helps, not decides

When a customer describes a problem, the Gemini API turns the text into structured fields: device type, issue category, complexity, confidence and keywords. Those fields feed the technician recommendations. If Gemini fails or times out, a rule-based keyword fallback still classifies the request, so the booking flow never stops because of the AI.

## Real time, with a safety net

Booking chat runs over WebSocket, with a polling fallback for unstable connections. Status changes and notifications go out in the app, by email and on Telegram. Kakao Maps shows nearby technicians, the distance and an ETA.

## Shipping it

Fixora runs on an Ubuntu VPS with Docker and NGINX. Deploying it myself taught me as much as writing the code: environment variables, reverse proxies and keeping every service running after a restart.

## What I would do differently

Fixora has a decision log: short notes on *why* each choice was made. I would start it even earlier next time. Every time I came back to a part of the system, those notes saved me from re-deciding things.`,
    },
  },
  {
    slug: 'fine-tuning-convnext-for-vehicle-recognition',
    category: ArticleCategory.AI_ML,
    featured: false,
    tags: ['PyTorch', 'ConvNeXt', 'Computer Vision'],
    daysAgo: 4,
    title: {
      en: 'Fine-Tuning ConvNeXt-Tiny for 37 Vehicle Classes',
      ko: '37개 차량 클래스를 위한 ConvNeXt-Tiny 파인튜닝',
    },
    excerpt: {
      en: 'How CarVia recognises vehicles from a photo: the data split, honest test numbers and the confidence gate that decides when the model should say "not sure".',
      ko: 'CarVia가 사진으로 차량을 인식하는 방법: 데이터 분할, 솔직한 테스트 결과, 그리고 모델이 "확신하지 않음"이라고 말해야 할 때를 정하는 신뢰도 게이트.',
    },
    content: {
      en: `CarVia recognises a vehicle from a single photo and returns its five most likely classes with a confidence for each. Under the hood is a ConvNeXt-Tiny model fine-tuned with PyTorch and torchvision.

## The data

5,466 images across 37 vehicle classes, split once and never mixed:

- 3,808 for training
- 803 for validation
- 855 for the final test

I checked that no image appears in two splits. A model that has seen the test set is not being tested.

## The numbers, on the test set

- Top-1 accuracy: **71.1%**
- Top-3 accuracy: **83.6%**
- Top-5 accuracy: **88.3%**
- Macro F1: **0.696**

Top-1 is the honest headline. Many classes look alike from some angles, and the confusion matrix shows exactly which ones: the hardest pairs are models of the same brand, such as the Mercedes C, E and S-Class or the BMW X3, X5 and 5 Series.

## Knowing when to say "not sure"

A model always returns an answer, even for a blurry photo of a parking lot. So CarVia only accepts a prediction when two things hold:

- confidence is at least **45%**, and
- it is at least **8 points** ahead of the next class.

On the validation set, a looser setting (35% confidence, no margin) answered 78.8% of photos and was right 82.3% of the time. The chosen gate answers 67.7% of photos and is right 87.5% of the time. For a user, a clear "please try another photo" is better than a confident wrong answer.

## Serving it

The model runs on a VPS and answers in about 250 ms per image on average.

## What I learned

Accuracy is one number. What makes a model useful is knowing *where* it fails and building the product around that.`,
    },
  },
  {
    slug: 'building-products-while-studying-in-korea',
    category: ArticleCategory.PERSONAL,
    featured: false,
    tags: ['Korea', 'Learning', 'Career'],
    daysAgo: 8,
    title: {
      en: 'Building Products While Studying in Korea',
      ko: '한국에서 공부하며 서비스를 만든다는 것',
    },
    excerpt: {
      en: 'A master’s degree, remote engineering work and my own projects at the same time: what keeps it manageable, and what I had to let go of.',
      ko: '석사 과정, 원격 개발 업무, 개인 프로젝트를 동시에 하면서 배운 것: 무엇이 버티게 해 주었고 무엇을 내려놓아야 했는지.',
    },
    content: {
      en: `Since March 2025 I have been doing a master's degree in Financial Management at Inje University in Korea. For most of that time I was also working remotely as a full-stack and AI developer, and building my own products on the side. This is not a productivity guide, just what has worked for me.

## One serious project at a time

Fixora is my flagship: the one project that gets real depth. Smaller experiments like FoodAI stay small on purpose, with a clear scope and an honest write-up of their limits.

## Write things down

Studying and working in parallel means coming back to code after days away. Short notes on why I made a decision, what is unfinished and what to do next made those restarts quick instead of painful.

## Finance and engineering meet

Studying financial management changed how I look at my own projects. Payments, deposits and settlements in Fixora are not just tables in a database; they are promises to real people, and they need the same care as the money they represent.

## Korea itself

Living here keeps the work grounded. Fixora uses Kakao Maps and is built for the Korean market because that is the market I see every day.

## What I let go of

Perfection. A working, deployed version that people can open beats a perfect one that only exists on my laptop.`,
    },
  },
  {
    slug: 'lessons-from-remote-full-stack-work',
    category: ArticleCategory.FREELANCE,
    featured: false,
    tags: ['Remote Work', 'Deployment', 'APIs'],
    daysAgo: 12,
    title: {
      en: 'Lessons From Three Years of Remote Full-Stack Work',
      ko: '3년간의 원격 풀스택 개발에서 얻은 교훈',
    },
    excerpt: {
      en: 'What remote work for ITC Global and NGroup taught me about APIs, deployment, security and connecting AI to real services.',
      ko: 'ITC Global과 NGroup에서 원격으로 일하며 배운 API, 배포, 보안, 그리고 AI를 실제 서비스에 연결하는 법.',
    },
    content: {
      en: `From June 2023 to December 2024 I worked remotely as a full-stack developer for ITC Global, and from January 2025 to July 2026 as a full-stack and AI developer for NGroup. Remote work rewards a few habits more than any framework does.

## Agree on the API first

A lot of my work was analysing problems that sat between the frontend and the backend, in how data was shaped and passed. Improving the response structures and keeping them consistent made both sides simpler.

## Own the deployment

Knowing how the code runs in production makes you a better developer. PM2 to keep processes alive, NGINX as a reverse proxy, and a simple deployment script on a Linux VPS meant a release was a routine, not an event.

## Security is part of the feature

JWT authentication, role-based access and separate user and admin interfaces were never "later" tasks. Adding them at the end is always harder than designing them in.

## Write it down clearly

In a remote team, written updates do most of the work. A clear description of what changed, why, and how to test it saves a lot of back and forth.

## Connect AI to the product

At NGroup I connected fine-tuned image classifiers to the backend through FastAPI inference APIs and integrated the Gemini API for analysis. A model only creates value once it is wired into a working service.`,
    },
  },
];
