# Phase 4 — Deep Learning

**Goal:** understand neural networks well enough to work with transformers.

**Definition in one line:** deep learning trains networks of stacked layers to learn features from data. PyTorch is the main tool you use to load, train, and run these networks.

```mermaid
flowchart LR
    D[Data + labels] --> L[DataLoader: batches]
    L --> F[Forward pass]
    F --> P[Prediction]
    P --> LOSS[Loss]
    LOSS --> B[Backward pass: gradients]
    B --> O[Optimizer step]
    O --> Z[Zero gradients]
    Z --> F
    F -. every epoch .-> V[Validation: model.eval, no grad]
```

## 4.1 Neural network basics

**Definition.** A neuron computes a weighted sum of inputs plus a bias, then applies an activation. A neural network is layers of neurons stacked so later layers learn from earlier features.

- **Neuron:** weighted sum of inputs + bias, then an activation.
- **Perceptron:** one neuron. **MLP:** layers of neurons, fully connected.
- **Activations:** Sigmoid (0–1, saturates), Tanh (−1–1), ReLU (fast, sparse), GELU and SwiGLU (used in modern transformers).
- **Forward pass:** inputs flow through layers to a prediction.
- **Backpropagation:** compute loss, then use the chain rule to send gradients backward and update weights.
- **Weight init:** Xavier/He keep signal scale stable. Bad init can stop learning.
- **Vanishing/exploding gradients:** in deep networks gradients shrink or blow up. Fixes: ReLU, normalization, residual connections, careful init, gradient clipping.

**Watch out.** A model with zero training loss can still be useless. Always check validation loss and a real task metric.

## 4.2 Training techniques

**Definition.** Training techniques are extra rules that make deep networks easier to optimize and less likely to overfit.

- **Batch norm:** normalizes across the batch. Common in CNNs. Mean and variance come from the batch, so it behaves differently at inference.
- **Layer norm:** normalizes across features per sample. Standard in transformers; works with any batch size.
- **Dropout:** randomly zeroes units during training to prevent overfitting. Off at eval time.
- **Residual connection:** `y = x + f(x)`. Lets gradients skip layers. Used in every modern model.
- **Gradient clipping:** cap gradient size to stop explosions.

**Watch out.** Forgetting `model.eval()` leaves dropout on and gives noisy predictions. Forgetting `model.train()` turns dropout off during training.

## 4.3 CNNs (images)

**Definition.** A convolutional neural network (CNN) is a network for grid data such as images. Small filters slide over the input and detect local patterns.

- **Convolution:** a small filter slides over the image and detects patterns (edges, textures).
- **Pooling:** shrinks the map (max or average) and keeps the strongest signal.
- **Architectures:** LeNet → AlexNet (deep learning breakout) → VGG (simple, deep) → ResNet (residual connections).
- **Transfer learning:** start from an ImageNet-trained network and fine-tune on your data. Big accuracy win with small data.
- **Uses:** image classification, object detection, segmentation.

```mermaid
flowchart LR
    I[Image 224 x 224 x 3] --> C1[Conv + ReLU]
    C1 --> P1[Pool]
    P1 --> C2[Conv + ReLU]
    C2 --> P2[Pool]
    P2 --> FL[Flatten]
    FL --> FC[Fully connected]
    FC --> O[Class probabilities]
```

**Watch out.** Augmentation must match reality. Horizontal flips help classify animals; they can change the meaning of X-rays, digits, or text.

## 4.4 RNNs (sequences)

**Definition.** A recurrent neural network (RNN) reads a sequence one token at a time and keeps a hidden state that acts as memory.

- RNN reads one token at a time and keeps a **hidden state** as memory.
- Problem: vanishing gradient over long sequences.
- **LSTM:** cell state plus input, forget, and output gates. Remembers longer.
- **GRU:** simpler version with two gates.
- **Bidirectional RNN:** reads forward and backward. Use when the whole sequence is available.
- **Seq2Seq:** encoder compresses input; decoder generates output (translation).
- **Beam search:** keep the top K partial outputs instead of only the best one.

**Watch out.** RNNs process tokens one by one, so they cannot fully use parallel GPUs. Transformers replaced them for most language tasks by using attention to process all tokens at once.

## 4.5 Attention (before transformers)

**Definition.** Attention lets a decoder look at all encoder states and learn which ones matter for the current output token. It is a "soft alignment".

- Attention lets the decoder look at all encoder states with learned weights = "soft alignment".
- **Additive (Bahdanau) vs multiplicative attention.** Additive adds vectors through a small network; multiplicative uses dot products.
- It removed the bottleneck where the whole input had to fit in one fixed vector.
- Transformers = attention without recurrence (see [Phase 5](05-nlp-transformers.md)).

**Why it matters.** Before attention, a long sentence was squeezed into one vector. Attention lets the model look back at every input step, which is the key idea behind the transformer.

## 4.6 PyTorch (master this)

**Definition.** PyTorch is the main Python framework for deep learning. It provides tensors on GPU, automatic gradients, layers, optimizers, and data loaders.

- **Tensor:** a NumPy-like array that can run on GPU. `.to(device)` moves it.
- `torch.nn.Module`: base class for models. Define layers in `__init__`; define data flow in `forward`.
- `torch.optim`: Adam, SGD, etc.
- **Dataset + DataLoader:** your data class and batching/shuffling loader.
- **Training loop:** forward → loss → `loss.backward()` → `optimizer.step()` → `optimizer.zero_grad()`.
- `model.train()` enables dropout; `model.eval()` disables it.
- `torch.save` / `torch.load` for weights. Prefer `state_dict()`.
- `.requires_grad` marks tensors to track; `torch.no_grad()` disables gradients for inference.
- Custom loss = any differentiable function; use `nn.CrossEntropyLoss` for classification (it expects raw logits).
- LR schedulers change the learning rate over time.

```python
import torch
model = torch.nn.Linear(10, 1).to("cuda")
opt = torch.optim.Adam(model.parameters(), lr=1e-3)
for x, y in loader:
    x, y = x.to("cuda"), y.to("cuda")
    loss = torch.nn.functional.mse_loss(model(x), y)
    opt.zero_grad(); loss.backward(); opt.step()
```

**Watch out.** Calling `opt.zero_grad()` at the wrong time accumulates old gradients. Put it before `loss.backward()`, or call `set_to_none=True`. Use `with torch.no_grad():` for validation and inference to save memory.

## 4.7 Transfer learning

**Definition.** Transfer learning reuses a model trained on a large dataset and adapts it to your smaller task.

- **Pretraining:** learn general patterns on a large dataset.
- **Fine-tuning:** update some or all weights on your task.
- **Feature extraction:** freeze the base and train only the new head.
- Freezing layers saves compute and reduces overfitting.
- ImageNet for vision was the "ImageNet moment"; BERT and GPT did the same for NLP.
- HuggingFace `from_pretrained()` loads pretrained models in one line.

**Watch out.** A lower learning rate for the pretrained layers helps prevent forgetting. Always compare against the base model without fine-tuning.

## Projects

- 🟢 **Image Classifier** – fine-tune ResNet-18 on 5 classes.
- 🟡 **Sentiment: LSTM vs BERT** – build an LSTM, then use BERT; compare.
- 🔴 **Mini GPT from Scratch** – full transformer in PyTorch; train on Shakespeare.

## Check yourself

1. Why do residual connections help deep networks train?
2. Layer norm vs batch norm: where is each used?
3. What is the difference between an RNN and attention for long sequences?
4. Write the five steps of a PyTorch training loop from memory.
5. When do you fine-tune all layers vs only the head?
6. What happens if you forget `model.eval()` before inference?
