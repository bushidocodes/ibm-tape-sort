# Tape drives and tape sorting

This page lists the figures the simulator uses and where they come from. Nothing here is a quotation unless it is copied from the linked source. Where a number is calculated from those figures, the arithmetic is shown.

## IBM 726

IBM announced the 726 magnetic tape reader/recorder on May 21, 1952, for the 701. The archived IBM history page says the tape was about half an inch wide, oxide-coated, and non-metallic; information was recorded in six channels plus a seventh redundancy channel; density was 100 bits per linear inch; and the tape reached full speed in 1/100 of a second, before moving half an inch. Standard supplies included two 1,200-foot reels and two 200-foot reels. The unit handled two reels at once.

- IBM Archives, “IBM 726 Magnetic tape reader/recorder,” archived copy: <https://web.archive.org/web/20160824044755/http://www-03.ibm.com/ibm/history/exhibits/701/701_1415bx26.html>

Harris, Phillips, Wells, and Winger, writing in the IBM Journal of Research and Development in 1981, use the 726 as the baseline IBM tape drive. They describe vacuum columns, pinch rollers on constantly turning capstans, and reels driven through magnetic-particle clutches. They give the 726 as 75 inches per second, 100 characters per inch, and 7,500 characters per second. On the 701 the six data bits were called a “copy group”; “character” came in with the 727 and the 702. The same paper’s table lists the 726 row under 1953, the year of first customer ship in their telling, which is later than the 1952 announcement.

- J. P. Harris, W. B. Phillips, J. F. Wells, and W. D. Winger, “Innovations in the Design of Magnetic Tape Subsystems,” IBM Journal of Research and Development, vol. 25, no. 5, September 1981. Bitsavers copy: <https://bitsavers.org/pdf/ibm/IBM_Journal_of_Research_and_Development/255/ibmrd2505ZD.pdf>

The simulator uses 75 in/s, 100 characters per inch, a 1-inch end-of-record gap, 10 ms start and 10 ms stop, and rewind at the read speed of 75 in/s. The 1-inch gap and the separate start and stop times are the summary figures in the Wikipedia table for the 726; the half-inch start distance is the IBM archives sentence above. Rewind is not given a higher speed in the Harris account of the 726.

- Wikipedia, “IBM 726,” <https://en.wikipedia.org/wiki/IBM_726> (secondary; the gap and start/stop cells)

## IBM 727

The 1956 customer-engineering manual (Form 22-6681-0) is the main source for the 727:

- Tape is nominally 1/2 inch wide, up to 2,400 feet, on a reel 10½ inches in diameter.
- The tape is fed at 75 inches per second. Bits are written about every 67.2 microseconds, “about 200 bits” to the inch.
- One 2,400-foot reel “can contain the information on about 20,000 80-column cards.”
- The combined distance to stop and restart is about 3/4 inch. Nothing is written there, because the tape is not up to speed.
- The file reel is on the left and the machine reel is on the right. Tape runs through the read/write and erase heads. Vacuum columns under the reels are the buffer, so the tape can cross the head without the reels turning at the same instant. The columns are transparent. Their inside cross-section is given as 2½ by 0.510 inches. Vacuum is “about eight inches of water.”
- Reel-drive clutches are driven by two ¼ HP, 220 V AC motors at 1,140 rpm. That is the motor speed, not the speed of the reel of tape.
- Start-stop time, checked with an oscilloscope, is adjusted to 4.5–5.5 ms in both directions.
- The panel has a select switch, a select light, a start button, and a ready light. High-speed rewind is a separate sequence from slow-speed rewind; the manual describes capstans retracting and tape leaving the columns for the high-speed portion. The pages used here do not state a high-speed rewind in inches per second.

- IBM, Customer Engineering Manual of Instruction, 727 Magnetic Tape Unit and Tester, Form 22-6681-0, 1956. <https://bitsavers.org/pdf/ibm/magtape/727/22-6681-0_IBM_727_Magnetic_Tape_Unit_and_Tester_CE_MOI_1956.pdf>

Harris et al. list the 727, first customer ship 1955, at 75 in/s, 200 characters per inch, 15,000 characters per second, and say the 10½-inch reel holding 2,400 feet “was to achieve widespread use in the industry for the next twenty-five years.”

The simulator uses 75 in/s, 200 characters per inch, a ¾-inch gap, and 5 ms start and stop. High-speed rewind is taken as 500 in/s average from the Wikipedia summary of the 727. That figure was not found in Form 22-6681-0.

- Wikipedia, “IBM 727,” <https://en.wikipedia.org/wiki/IBM_727> (secondary, for the 500 in/s rewind average only)

## IBM 729 II, III, and IV

The 1959 customer-engineering manual of instruction, Form 223-6845 (the Bitsavers file is named 223-6861), compares the models:

| | 729 II | 729 III | 729 IV |
| --- | --- | --- | --- |
| Tape speed | 75 in/s | 112.5 in/s | 112.5 in/s |
| Bit density, as printed | 200 | 555 | 555 |
| Write pulse | 67.2 µs | 16 µs | 16 µs |

The same manual’s machine specification: about 1,000 pounds; 33 inches long, 29 inches wide, 69 inches high; vacuum about 16 inches of water; 208 V, three-phase, 60 cycles; about 6.4 A; 1.34 kVA.

Tape: width 0.498 ± 0.002 inch; total thickness 0.0022 inch (+0.0003/−0.0004 as printed). About ¼ inch to stop, about 3/16 inch to get up to speed, and a write delay so that travel before writing is about ½ inch. “The combined distance required to stop and start writing is ¾ inch.”

- IBM, Customer Engineering Manual of Instruction, 729 II, III, and IV Magnetic Tape Units, Form 223-6845, 1959. <https://bitsavers.org/pdf/ibm/7090/ce/223-6861_7090_CE_MoI_2C_729-II_729-III_729-IV_Magnetic_Tape_Units_1959.pdf>

A later head-comparison chart in the customer-engineering reference manual prints 555.5 bits per inch and the matching character rates: 729 II at 75 in/s records 200 bpi (15 kc) or 555.5 bpi (41.7 kc); 729 IV at 112.5 in/s records 200 bpi (22.5 kc) or 555.5 bpi (62.5 kc).

- IBM, Customer Engineering Reference Manual, 729 II, III, IV, Form 223-6868-2. <https://ibm-1401.info/0KenShirriff/223-6868-2-CE-RefMan-729.pdf>

Harris et al. print 556 characters per inch and 62,550 characters per second for the 729 III at 112.5 in/s. The product 112.5 × 556 is 62,550. Their table does not give a separate row for the 729 IV; the 1959 manual gives the IV the same speed and density as the III.

The Computer History Museum’s 1401 tape-unit notes quote an operating-characteristics table (they cite the 1401 manuals A24-3069 and the operator’s guide):

| | 729 II | 729 IV |
| --- | --- | --- |
| Density | 200 or 556 | 200 or 556 |
| Speed | 75 in/s | 112.5 in/s |
| Interrecord gap | ¾ in | ¾ in |
| Character rate | 15,000 or 41,667 | 22,500 or 62,500 |
| High-speed rewind | 1.2 min | 0.9 min |
| Regular rewind | 75 in/s | 112.5 in/s |

- Computer History Museum, “729 Tape Unit,” <https://ibm1401.computerhistory.org/729-Info.html>

The simulator’s 729 IV runs at 112.5 in/s and 556 characters per inch, so the streaming rate on screen is 62,550 characters per second. The 0.9-minute high-speed rewind of a 2,400-foot reel is 2,400 × 12 / 54 = 533⅓ inches per second average. The 729 II model uses the same 556 density at 75 in/s (75 × 556 = 41,700) and the 1.2-minute rewind, which is 400 inches per second average. The 1959 manual’s “555” and the operator table’s “62,500” and “41,667” are the same recording, rounded differently; 555.5 × 112.5 = 62,493.75.

The same CHM page describes the operator panel used on the 729 with a 1401: a yellow SELECT light when the program selects the unit, a READY light for automatic operation, LOW DENSITY and HIGH DENSITY lights, and a file-protect light that is on when the reel has no write-enable ring, and also during load, rewind, or unload. The file reel is on the left and the take-up reel on the right. Reels are 10.5 inches and hold 2,400 feet. Those are the lamps drawn on every cabinet. The 727’s own panel, in Form 22-6681-0, is the smaller set (select and ready); the extra density lamps are the 729’s.

## Why an 80-character record is mostly gap

The block in this program is one 80-character card image, the unit M. R. Cannon names as the usual early record (“often 80-character images of the popular tabulating card”).

- M. R. Cannon, “Introduction to Computer Tape Recorders,” IBM TR 82.0243, December 1985. <https://bitsavers.org/pdf/ibm/magtape/papers/IBM_TR-82_0243_Introduction_to_Computer_Tape_Recorders_Dec85.pdf>

On a 729 IV at 556 characters per inch the data occupies 80 / 556 ≈ 0.144 inch. The gap is 0.75 inch. The gap is 0.75 / (0.75 + 0.144) ≈ 84% of the tape length of the block, and the same share of the block’s time if the whole length is timed at 112.5 in/s. Real sorts blocked many card images into one tape record so the gap was paid once per block. This program leaves the records unblocked on purpose, so that share stays visible. The on-screen clock uses

```
time = (characters / density + gap) / tape speed
```

for every read or write. That is the estimating formula implied by a stated speed, density, and gap. It is not a second copy of the 5 ms start time added on top of the gap; the manual presents the gap as the distance the start and the stop consume.

The lead and tail of the gap used to shape the picture (½ inch before the data, ¼ inch after it) are the 729 manual’s “about ½ inch” of travel before writing and “about ¼ inch” to stop. They add to the ¾-inch gap. For the 726 the archives give “before moving half an inch” to reach speed, and the model uses a 1-inch gap split in half.

## Reels

Flange diameter is the 10½ inches in the 727 manual. Tape thickness 0.0022 inch is the 729 manual. The hub radius drawn in the program, 2.25 inches, is not a figure from those manuals. It is a display assumption: the area of 2,400 feet of 0.0022-inch tape is 28,800 × 0.0022 ≈ 63.4 square inches, and a hub of 2.25 inches then puts the pack radius near 5.0 inches, just inside a 5.25-inch flange. Reel rpm on screen is tape speed divided by the pack circumference. A full file reel therefore turns slower than the nearly empty machine reel. The 1,140 rpm motors in the 727 manual drive the clutches, not the reel flanges, and are not drawn as reel speed.

The machine reel is given a 40-foot wrap at load point so it is not a bare hub. That length is also a display assumption.

Vacuum columns are drawn as the band the loop moves in, not as a measured column length. The 727 manual gives the cross-section and not a length in the pages used here. Harris et al. describe the column as the low-inertia buffer between capstan and reel, with switches along the column engaging the clutches. The picture’s loops drift while the capstan moves tape and then jump back when a clutch kicks. That is the behavior the manual describes, not a tracing of a particular switch setting.

## The payroll job

IBM’s 1955 booklet for the 705 describes tape units at 15,000 characters per second, 200 characters per inch, a 10½-inch reel of 2,400 feet, and a ¾-inch gap. It walks through an hourly payroll: daily transactions on tape are combined with week-to-date earnings, and the employee master tape holds year-to-date figures. A separate daily procedure sorts job records from employee sequence into job sequence. The booklet says a single reel can hold over 50,000 grouped records of 100 characters.

- IBM, “IBM 705 Electronic Data Processing Machine,” 1955. Computer History Museum: <https://archive.computerhistory.org/resources/text/IBM/IBM.705_EDPM.1955.102646306.pdf>

The 702, announced earlier, is described in the archived IBM history as reading and writing tape at 15,000 characters a second, with one 2,400-foot reel holding the contents of 25,000 cards, and with 727 tape units as the magnetic-tape input-output.

- IBM Archives, “702 Data Processing System,” archived copy: <https://web.archive.org/web/20050421045156/http://www-03.ibm.com/ibm/history/exhibits/mainframe/mainframe_PP702.html>

The demo is a payroll file of that kind, run on six 729 IV drives. The 705 booklet’s own tape speed is the 727’s 15,000 characters per second. The 729 IV is the later, faster transport (announced in the same family; Harris dates the 729 III’s higher rate to 1958). The screen says so. It does not claim that a 1955 model 705 was shipped with 729 IV drives.

Thomas Haigh’s account of early IBM data-processing software describes the 705 Generalized Sorting Program, Sort 51 (1956, form 32-6831): the file was split across tapes and merged by repeated passes, and the routine kept only a few records in memory. A program listing is identified on a 705 software archive as form 32-6831.

- Thomas Haigh, “How Data Got its Base: Generalized Information Storage Software in the 1950s and 60s,” draft, <https://tomandmaria.com/Tom/Writing/HowThe%20DataGotItsBaseDRAFT.pdf>
- 705 software index noting form 32-6831: <http://www.sky-visions.com/ibm/ibm705_soft.shtml>

This program’s “records in memory” control is that idea: initial runs are sorted blocks of M records. It does not reproduce Sort 51, and it does not use replacement selection (which makes longer runs than M).

## Balanced, polyphase, and cascade

**Balanced merge.** With an even number of drives the runs are written round-robin onto half of them and merged onto the other half, and the banks swap. With 6 drives that is a 3-way merge; with 4 drives, a 2-way merge. With 5 drives the fifth is spare and the sort uses four. With 3 drives there is no even split: runs are merged onto the single free drive, then copied back onto two drives if more than one run remains. That extra copy is the cost of a 2-way merge when only three drives exist.

**Polyphase.** R. L. Gilstad, “Read-backward polyphase sorting,” Communications of the ACM, 1963, says cascade sorting was developed in 1957 and that polyphase was found in 1960 while planning a read-forward cascade. The version here is read-forward: a drive is rewound before it is read from the start. Read-backward polyphase, the subject of that paper, is not simulated.

- R. L. Gilstad, “Read-backward polyphase sorting,” Communications of the ACM 6, 1963. <https://dl.acm.org/doi/10.1145/366552.366562>

R. L. Shores, in an IBM technical report of 1967, describes the distribution: for three tapes the run counts are consecutive Fibonacci numbers; each phase merges onto the empty tape until one input is exhausted; that tape becomes the next output. He notes that with fewer than eight drives, polyphase generally takes fewer passes than a balanced merge.

- R. L. Shores, “System/360 Sorting Techniques,” IBM, 3 October 1967. <https://bitsavers.org/pdf/ibm/technical_information_exchange/Z77-7257_Shores_-_System_360_Sorting_Techniques_19671003.pdf>

The counts in the program follow the recurrence: from a descending level (a1 ≥ a2 ≥ … ≥ aP), the next level is (a1+a2, a1+a3, …, a1+aP, a1), starting from (1, 0, …, 0). For three tapes the totals are 1, 2, 3, 5, 8, 13, …. For four tapes they are 1, 3, 5, 9, 17, 31, …. Dummy runs pad up to the next perfect total. They take a slot in the merge and no tape time. A dummy is not written as a block.

**Cascade.** E. F. Toner, “Sorting Technology in Programming,” IBM, 9 July 1964, defines a cascade pass on T drives: merge T−1 inputs until one empties, then T−2, and so on down to a 2-way merge. Runs left on the last input are not copied.

- E. F. Toner, “Sorting Technology in Programming,” IBM, 9 July 1964. <https://bitsavers.org/pdf/ibm/technical_information_exchange/Z77-4469_Toner_-_Sorting_Technology_in_Programming_19640709.pdf>

The initial counts use the cascade recurrence: from (a1, …, aP), the next level is (sum of all, sum of all but the last, …, a1). For six drives the perfect totals are 1, 5, 15, 55, …. For three drives the recurrence matches polyphase.

Knuth’s *The Art of Computer Programming*, volume 3, is the usual full write-up of both distributions. The recurrences above are the ones implemented and checked by the unit tests; the tests do not depend on a page number in Knuth.

## What the picture leaves out

- Records are not blocked. A real 705 sort grouped records to dilute the gap.
- The processor’s compare time is ignored. The clock is tape time only.
- Initial runs are sorted blocks of M records, not replacement-selection runs.
- Polyphase and cascade are read-forward. Later read-backward polyphase avoided some of the rewinds.
- The 727’s 500 in/s rewind, the 2.25-inch hub, the 40-foot machine-reel wrap, and the drawn length of the vacuum column are not manual figures. They are marked above.
- High-speed rewind uses one average speed for the whole rewind. The 727 manual’s sequence (capstans out, tape out of the columns, then a slow finish at load point) is simplified to “rewind pulls the tape taut and the reels spin faster.”
- No read-after-write retry, skew, or tape mark is simulated. A tape mark in the manuals is a separate one-character record; the program just stops at the last run.
- Capstan diameter is not taken from a manual, so the capstans spin as a sign that their motors are running (Harris: the 726 capstans were belt-driven and turned constantly) and no capstan rpm is shown.
- The demo’s wall clock is slower than the machine clock so a pass can be watched. The digits in the corner are machine seconds.
- When the clock is slowed, reel angles advance in machine time, so a full reel turns slowly on the screen. The file reel and the machine reel keep the ratio of their real rpm. The footer numbers are those real rpm, not the slowed picture.
