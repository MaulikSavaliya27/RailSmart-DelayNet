# RailSmart DelayNet: Train Delay Prediction with PyTorch

![Python](https://img.shields.io/badge/Python-3.12-blue)
![PyTorch](https://img.shields.io/badge/PyTorch-Neural_Network-ee4c2c)
![Jupyter](https://img.shields.io/badge/Jupyter-Notebook-f37626)

RailSmart DelayNet predicts **how many minutes late an Indian train will be at its next station**. It uses a small neural network (ANN) written in PyTorch, and a web page where you can try it. It is the neural-network companion to [RailSmart](https://github.com/MaulikSavaliya27/RailSmart), which predicts travel time with classical machine learning.

**Try it live:** [huggingface.co/spaces/MaulikS27/RailSmart-DelayNet](https://huggingface.co/spaces/MaulikS27/RailSmart-DelayNet)

![The RailSmart DelayNet web page](images/web_page.png)

## Results at a glance

Scores on **857 trains the model has never seen**:

| Model | MAE (min) | RMSE (min) | R² |
| --- | --- | --- | --- |
| **ANN-Regularised (best network)** | **5.13** | **11.29** | **0.944** |
| Guess "same delay as the last stop" | 6.08 | 12.84 | 0.928 |

About **72%** of the predictions are within 5 minutes.

## Project structure

```text
RailSmart-DelayNet/
├── data/
│   ├── delay_sample.csv            # every stop of 30,000 real journeys
│   └── station_zone.csv            # railway zone of each station
├── notebooks/
│   ├── 1_data_preparation.ipynb    # clean the data and create the features
│   ├── 2_eda.ipynb                 # charts
│   └── 3_modelling.ipynb           # train the networks in PyTorch
├── models/best_model.pth           # the trained network
├── images/                         # charts
├── index.html                      # the web page
├── web/                            # its style, code and model weights
├── deploy_to_hf.py                 # puts the page online on Hugging Face
├── make_sample.py                  # how the sample was made (optional)
└── requirements.txt
```

## How to run

**The web page:** open `index.html` in a browser. It needs no server and no Python.

**The notebooks:** open a terminal in the project folder and run:

```bash
pip install -r requirements.txt
jupyter notebook
```

Then run the notebooks in order: 1, 2, 3. Notebook 1 creates `data/clean_data.csv`, which the other two need. Notebook 3 takes about a minute. It uses an NVIDIA GPU if PyTorch can find one, and the CPU if not.

On Windows, plain `pip install torch` gives the CPU version. For the GPU version, use the command from [pytorch.org](https://pytorch.org/get-started/locally/).

---

## 1. Data preparation

Each row is one stop of one journey. Every feature is something we know **before** the train arrives:

| Feature | Meaning |
| --- | --- |
| `prev_delay` | How late the train was at the previous stop |
| `gap_min` | Scheduled minutes from the previous stop to this one |
| `seq`, `stops_left` | Stop number, and how many stops remain |
| `sched_hour`, `sched_dow`, `sched_month` | Scheduled hour, day of the week and month |
| `category` | Type of train |
| `zone` | Railway zone of the station |

After cleaning, 445,204 of the 481,505 rows remain, from 4,285 trains.

## 2. What the data shows

**A late train usually stays late.** In about 71% of cases the delay changes by 5 minutes or less. So "the same delay as the last stop" is already a good guess, and the network has to beat it.

**Trains catch up before the last stop.** They lose a minute or two at most stops, but make up about 15 minutes before the last one.

![Change in delay by stops left](images/change_by_stops_left.png)

**Trains run latest around 2 AM** and are most punctual around 7 AM.

<img src="images/delay_clock.png" alt="Average delay by hour" width="420">

## 3. The neural networks

The network predicts the **change in delay** since the previous stop:

`predicted delay = previous delay + predicted change`

| Network | Hidden layers | Extra tools |
| --- | --- | --- |
| ANN-Baseline | 128, 64 | None |
| ANN-Regularised | 128, 64 | BatchNorm, Dropout, L2 |
| ANN-Deep | 256, 128, 64 | BatchNorm, Dropout, L2 |

All three use the Adam optimiser and L1 loss (the average error in minutes) for 30 epochs.

**A fair test:** we split by *train number*, so a train is in only one group: 64% of trains for training, 16% for validation and 20% for the test.

We choose the best network on the **validation** trains:

| Model | MAE (min) | RMSE (min) | R² |
| --- | --- | --- | --- |
| **ANN-Regularised** | **5.12** | **11.72** | **0.951** |
| ANN-Deep | 5.12 | 11.76 | 0.950 |
| ANN-Baseline | 5.22 | 11.91 | 0.949 |
| Same delay | 5.97 | 13.00 | 0.939 |
| Linear Regression | 6.23 | 12.72 | 0.942 |

ANN-Regularised and ANN-Deep are almost equal, so a bigger network does not really help. The chosen network is then checked once on the test trains:

![Test results](images/test_results.png)

## 4. The web page

Notebook 3 saves the weights of the network to `web/data.js`. The page does the same calculation as PyTorch in a few lines of JavaScript, so it predicts instantly in the browser.

The page is online as a free Hugging Face Space. To update it after running notebook 3, log in once with `hf auth login`, then run:

```bash
python deploy_to_hf.py
```

## Limitations

- The model cannot foresee sudden problems such as fog, accidents or signal failures. These cause its biggest errors.
- About 25% of the rows have an unknown zone, because those stations are not in the zone file.
- Garib Rath, Shatabdi and Rajdhani trains have few examples in the sample.

## Team

Made by **Maulik**, **Sakshi** and **Shounak** at C-DAC Kharghar.

## Data credit

[Indian Railways train delays](https://huggingface.co/datasets/pjay-in/indian-railways-delays) by pjay-in, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `delay_sample.csv` is a random sample of 30,000 journeys from February 2025 to February 2026, with some columns removed.
