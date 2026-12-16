# Phase 11 — Generative AI (Beyond Text)

**Goal:** know how models generate images, audio, and video, and how to use them in products.

**Definition in one line:** generative AI learns the pattern of data (images, audio, video) and samples new data from that pattern. You mostly call these models through APIs and add controls, safety, and cost limits.

```mermaid
flowchart LR
    A[Training data: images, audio, video] --> B[Learn a generative model]
    B --> C[VAE: encode to latent space]
    B --> D[GAN: generator vs discriminator]
    B --> E[Diffusion: learn to remove noise]
    C --> F[Text prompt or reference input]
    D --> F
    E --> F
    F --> G[Generated image, audio, or video]
    G --> H[Safety filter and quality check]
    H --> I[Product feature]
```

## 11.1 Variational Autoencoders (VAE)

**Definition.** A VAE is a neural network that compresses data into a small latent space and reconstructs it. It learns a smooth space you can sample from.

- **Encoder** maps data to a distribution (mean `μ` and variance `σ²`); **decoder** rebuilds data from a sample.
- Loss = reconstruction loss + KL divergence (keeps the latent space smooth and close to a prior).
- **Reparameterization trick:** sample with `z = μ + σ·ε`, where `ε` is random noise, so gradients can flow through the sample.
- **Uses:** image generation, anomaly detection, and the latent space inside Stable Diffusion.
- In Latent Diffusion, the VAE compresses a 512×512 image to a smaller latent grid, making diffusion much cheaper.

## 11.2 GANs

**Definition.** A generative adversarial network (GAN) trains two networks against each other. The generator makes fake data; the discriminator tries to tell fake from real.

```mermaid
flowchart LR
    N[Random noise] --> G[Generator]
    G --> F[Fake image]
    R[Real image] --> D[Discriminator]
    F --> D
    D --> O{Real or fake?}
    O -->|loss| G
    O -->|loss| D
```

- **Generator** makes fakes; **Discriminator** guesses real vs fake. They train in a minimax game.
- **Mode collapse:** the generator makes the same output for many inputs. This is the main challenge.
- **Variants:** conditional GAN (class label as input), DCGAN (convolutional), StyleGAN (high-quality faces).
- **Uses:** image synthesis, style transfer, super-resolution.

**Watch out.** GAN training is unstable. If the discriminator becomes too strong, the generator gets no useful gradient. Monitor both losses and sample grids.

## 11.3 Diffusion models

**Definition.** A diffusion model learns to remove noise from data. To generate, it starts from pure noise and denoises step by step toward a realistic sample.

```mermaid
flowchart LR
    D[Clean image] -->|forward process: add noise step by step| N[Pure noise]
    N -->|reverse process: model predicts noise and removes it| G[Generated image]
    P[Text prompt] -->|conditioning: CLIP text embedding| G
    C[ControlNet: edges, pose, depth] --> G
```

- **Forward process:** add noise to data step by step.
- **Reverse process:** a network predicts the noise and removes it.
- **DDPM:** standard denoising diffusion; many slow steps.
- **Score matching:** learn the direction of higher data density.
- **DDIM:** fewer steps for faster sampling.
- **Classifier-free guidance:** trade diversity for prompt adherence using the guidance scale. Higher guidance usually follows the prompt more closely but can look over-saturated.
- **Stable Diffusion:** diffusion in a VAE latent space + text conditioning (CLIP).
- **ControlNet:** adds structural control (edges, pose, depth).

**Watch out.** More denoising steps improve quality only up to a point and cost more time. Fix the seed when comparing prompts.

## 11.4 Text-to-image APIs

**Definition.** Text-to-image APIs turn a prompt into an image and return a URL or bytes. You pay per image or per second of compute.

- DALL·E 3 (OpenAI), Stable Diffusion via Replicate/HuggingFace, Flux, Ideogram; Midjourney is UI-only.
- **Prompt tips:** subject, style, lighting, camera, composition; use **negative prompts** to remove unwanted things (supported by some models, not all).
- Check terms, image rights, and moderation rules.
- Cost and rate limits matter at product scale.

**Watch out.** Prompt quality is model-specific. A prompt that works on one model may fail on another. Keep a small prompt test sheet.

## 11.5 Multimodal AI

**Definition.** Multimodal AI handles more than one type of input, such as text plus image, audio, or video.

- **VLMs (Vision-Language Models):** take text + image. GPT-4o class, Claude vision, Gemini, LLaVA (open source).
- **CLIP:** connects text and images in one embedding space. It enables image search by text and zero-shot classification.
- **Uses:** captioning, visual Q&A, document understanding (invoices, forms), screenshot analysis.
- **How images reach a VLM:** the image is split into patches, encoded, and passed as tokens alongside text. More image detail usually means more tokens and higher cost.

**Watch out.** Small text in a screenshot may be misread. Send a high-resolution crop of the relevant region instead of the whole screen when accuracy matters.

## 11.6 Audio AI

**Definition.** Audio AI converts speech to text, text to speech, or generates music and voice.

- **Speech-to-text (STT):** OpenAI Whisper and hosted variants.
- **Text-to-speech (TTS):** OpenAI TTS, ElevenLabs, Coqui.
- **Music:** Suno, Udio.
- **Voice cloning:** reproduce a voice from samples. Requires consent and clear policy.
- **Real-time voice:** streaming STT → LLM → streaming TTS, plus a low-latency pipeline.
- **Latency risk:** the LLM is often not the slowest part. Audio buffering, network, and TTS startup add delay. Speak partial LLM output to TTS to hide latency.

```mermaid
flowchart LR
    M[Microphone] --> STT[Streaming STT: Whisper]
    STT --> LLM[LLM: generate short answer]
    LLM --> TTS[Streaming TTS]
    TTS --> S[Speaker]
    V[Voice activity detection] --> STT
    LLM -. barge-in: user speaks .-> V
```

## 11.7 Video AI

**Definition.** Video AI generates video from text or images, or understands existing video.

- **Text-to-video:** Sora, Runway, Pika.
- **Video understanding:** send video to Gemini, or sample frames and send them to a VLM.
- **Frame sampling:** read one frame every N seconds for long videos. Simple and cheaper than sending every frame.
- **How to choose a sample rate:** pick fast enough to catch changes in the scene. For a talking-head clip, one frame every few seconds may be enough; for a sports clip, it will miss the action.

**Watch out.** Frame-by-frame processing is simple but expensive and can miss motion and audio. Always estimate cost per minute of video before building.

## Projects

- 🟢 **Image + Text QA** – upload an image, ask a question (GPT-4o / Claude vision).
- 🟡 **Image Generation Pipeline** – text-to-image with style controls, image-to-image, moderation.
- 🔴 **Voice AI Assistant** – Whisper → LLM → TTS; streaming audio, wake word, multiple languages.

## Check yourself

1. What does the discriminator learn in a GAN?
2. Why is diffusion faster when the model works in a latent space?
3. What does classifier-free guidance control?
4. What does CLIP make possible?
5. Sketch the voice assistant pipeline and name the latency risk.
6. Why can sampling frames miss important events in a video?
