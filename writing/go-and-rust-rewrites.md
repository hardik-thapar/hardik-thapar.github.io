I'm a student, so everything here comes from reading, not from running production systems. But over the last year the same story kept showing up in my feed, and I wanted to write down what I make of it.

Big companies are moving old code to Go and Rust. The reason is never that the new language is cool. It's always that something hurt.

## Speed

In March 2025 Microsoft announced it was [porting the TypeScript compiler to Go](https://devblogs.microsoft.com/typescript/typescript-native-port/). The pitch was builds around 10x faster. [InfoQ's write-up](https://www.infoq.com/news/2025/05/new-typescript-compiler-10x-fast) says type-checking the VS Code codebase went from about 77 seconds to 7.5.

What I liked is that it was a port, not a rewrite. Same logic, different language. That seems to be how the sensible migrations go: you don't throw away years of decisions, you carry them across.

## Safety

Google's Android team [wrote](https://blog.google/security/rust-in-android-move-fast-fix-things/) that memory safety bugs fell below 20% of Android's vulnerabilities for the first time in 2025, and that Rust changes had a 4x lower rollback rate than C++ ones. Their approach was to focus on new code instead of rewriting everything.

In December 2025 the Linux kernel maintainers agreed that Rust in the kernel [is no longer an experiment](https://lwn.net/Articles/1050174/).

## The catch

The one I keep coming back to is the [Cloudflare outage on 18 November 2025](https://blog.cloudflare.com/18-november-2025-outage/). A database permissions change made a config file much bigger than the code expected, and the new proxy, written in Rust, panicked on an `unwrap()`. Half the internet noticed.

Rust took away a whole class of bugs, and a different class showed up anyway.

## What I take from it

- Migrations are driven by one specific pain, and the good ones are gradual.
- A language can remove certain mistakes. It can't remove the need to design for failure. A panic on bad input is still a crash.
- My read is that Go and Rust are less rivals than different answers. Go where simple and fast to ship matters, Rust where you can't afford certain bugs.

I haven't built anything serious in either yet. Go is the one I want to try first, on something where things are supposed to fail and recover. We'll see how that goes.
