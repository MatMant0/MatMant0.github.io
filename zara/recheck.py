"""Recheck of the ZARA summer blouse question, using the categories in the CSV.

Run:  python recheck.py fashion_data_2018_2022.csv
Needs: pandas, scipy
"""
import sys

import pandas as pd
from scipy import stats

df = pd.read_csv(sys.argv[1] if len(sys.argv) > 1 else "fashion_data_2018_2022.csv")

# 1. Do the categories agree with the product names?
#    "Heels" -> Shoes is the only product whose name doesn't contain its category.
in_name = [c.rstrip("s").lower() in n.lower() for n, c in zip(df.product_name, df.category)]
print(f"Category word found in product name: {sum(in_name)} of {len(df)}")
print("The rest:", df[[not x for x in in_name]].groupby(["product_name", "category"]).size().to_dict())

# 2. Summer sales and price per item, by category, with a 95% confidence interval
summer = df[df.season == "Summer"]
rows = []
for category, g in summer.groupby("category"):
    s = g.sales_count
    low, high = stats.t.interval(0.95, len(s) - 1, s.mean(), stats.sem(s))
    rows.append((category, len(s), s.mean(), low, high, g.price.mean()))
table = pd.DataFrame(rows, columns=["category", "items", "avg_units", "ci_low", "ci_high", "avg_price"])
print("\nSummer items\n", table.sort_values("avg_units", ascending=False).round(1).to_string(index=False))

# 3. Are the category differences bigger than chance?
f = stats.f_oneway(*[g.sales_count for _, g in summer.groupby("category")])
print(f"\nANOVA, summer sales by category: p = {f.pvalue:.2f}")

# 4. Do blouses sell worse in summer than in spring?
blouse = df[df.category == "Blouse"]
spring_s = blouse[blouse.season == "Spring"].sales_count
summer_s = blouse[blouse.season == "Summer"].sales_count
t = stats.ttest_ind(spring_s, summer_s, equal_var=False)
print(f"Blouses, spring {spring_s.mean():.0f} vs summer {summer_s.mean():.0f}: Welch t-test p = {t.pvalue:.2f}")
