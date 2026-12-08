At the start of 2026 I wanted to do real research, not another course project. I didn't know anyone in a lab, so I did the only thing I could: I cold-emailed professors. More than 110 of them.

Three replied and were ready to consider me.

I chose Prof. Kang-Ming Chang at the National Kaohsiung University of Science and Technology (NKUST) in Taiwan. I liked both the domain and the project, which was about developing LLM and deep neural network approaches to detect Alzheimer's disease from EEG. From March to May 2026 I worked on it remotely.

## The catch

A lot of EEG papers report very high accuracy for Alzheimer's detection, and many of those numbers come from epoch-level evaluation. The recordings are cut into short epochs, and the epochs are split randomly into train and test. Epochs from the same person end up on both sides, so the model can learn *who* someone is instead of whether they have the disease.

So we held ourselves to a stricter test: leave-one-subject-out. Train on every subject but one, test on the one left out, and repeat for everyone. The dataset was [OpenNeuro ds004504](https://openneuro.org/datasets/ds004504), 19-channel resting-state EEG from 65 subjects, Alzheimer's against healthy controls.

Under that protocol, accuracy came out about 9.4 percentage points lower than with epoch-level evaluation.

## What we got

| Model | Accuracy | AD recall |
|---|---|---|
| SVM + relative band power | 83.1% | 88.9% |
| EEGNet | 78.5% | n/a |
| Hybrid SIR-EEGNet | 81.5% | 88.9% |

The hybrid model adds a relative band power branch to EEGNet, and a gradient reversal layer that pushes it to ignore who the subject is, following Ganin et al. (2016).

Worth noticing: the simple SVM on band-power features scored a little higher than the deep model.

## Same lesson, twice

This is the second time leakage got me. In my [dengue forecasting project](https://medium.com/@hardikthapar1/dengue-forecasting-a-leap-back-to-basics-b2f3a9585c5a), my first great-looking result was also leakage. Both times the lesson was the same: when a number looks too good, check how you split the data before you celebrate.

The code and notebooks are on [GitHub](https://github.com/hardik-thapar/eeg-alzheimer-detection).
