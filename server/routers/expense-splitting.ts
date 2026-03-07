import { protectedProcedure, router } from "../_core/trpc";
import { z } from "zod";
import { getDb } from "../db";
import { expenses } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

export const expenseSplittingRouter = router({
  // 計算分帳結果
  calculateSplitting: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        participants: z.array(z.number()), // 用戶 ID
      })
    )
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 獲取所有花費
      const tripExpenses = await db
        .select()
        .from(expenses)
        .where(eq(expenses.tripId, input.tripId));

      // 計算每個人的總支出和應付款
      const balances: Record<number, { paid: number; shouldPay: number }> = {};

      // 初始化
      for (const participant of input.participants) {
        balances[participant] = { paid: 0, shouldPay: 0 };
      }

      // 計算每個人的支出
      for (const expense of tripExpenses) {
        const amount = Number(expense.amount);
        balances[expense.paidBy] = balances[expense.paidBy] || { paid: 0, shouldPay: 0 };
        balances[expense.paidBy].paid += amount;

        // 計算分帳人數
        const splitCount = expense.splitAmong?.length || input.participants.length;

        // 平均分配
        const perPerson = amount / splitCount;

        if (expense.splitAmong && expense.splitAmong.length > 0) {
          for (const participant of expense.splitAmong) {
            balances[participant] = balances[participant] || { paid: 0, shouldPay: 0 };
            balances[participant].shouldPay += perPerson;
          }
        } else {
          for (const participant of input.participants) {
            balances[participant].shouldPay += perPerson;
          }
        }
      }

      // 計算誰欠誰多少
      const settlements: Array<{
        from: number;
        to: number;
        amount: number;
      }> = [];

      const debtors: Array<{ userId: number; amount: number }> = [];
      const creditors: Array<{ userId: number; amount: number }> = [];

      for (const userIdStr in balances) {
        const id = Number(userIdStr);
        const balance = balances[id];
        const diff = balance.paid - balance.shouldPay;

        if (diff > 0.01) {
          creditors.push({ userId: id, amount: diff });
        } else if (diff < -0.01) {
          debtors.push({ userId: id, amount: -diff });
        }
      }

      // 配對債務人和債權人
      for (const debtor of debtors) {
        for (const creditor of creditors) {
          if (debtor.amount > 0.01 && creditor.amount > 0.01) {
            const settleAmount = Math.min(debtor.amount, creditor.amount);
            settlements.push({
              from: debtor.userId,
              to: creditor.userId,
              amount: Math.round(settleAmount * 100) / 100,
            });

            debtor.amount -= settleAmount;
            creditor.amount -= settleAmount;
          }
        }
      }

      return {
        balances,
        settlements,
        summary: {
          totalExpense: Object.values(balances).reduce((sum, b) => sum + b.paid, 0),
          perPersonAverage:
            Object.values(balances).reduce((sum, b) => sum + b.shouldPay, 0) /
            input.participants.length,
        },
      };
    }),

  // 生成分帳報告
  generateReport: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        format: z.enum(["json", "csv", "html"]).default("json"),
      })
    )
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 獲取所有花費
      const tripExpenses = await db
        .select()
        .from(expenses)
        .where(eq(expenses.tripId, input.tripId));

      // 按類別分組
      const byCategory: Record<string, number> = {};
      const byCurrency: Record<string, number> = {};

      for (const expense of tripExpenses) {
        const amount = Number(expense.amount);
        const cat = expense.category || "其他";
        const curr = expense.currency || "USD";
        byCategory[cat] = (byCategory[cat] || 0) + amount;
        byCurrency[curr] = (byCurrency[curr] || 0) + amount;
      }

      const report = {
        tripId: input.tripId,
        generatedAt: new Date().toISOString(),
        summary: {
          totalExpenses: tripExpenses.reduce((sum, e) => sum + Number(e.amount), 0),
          expenseCount: tripExpenses.length,
          currencies: byCurrency,
        },
        byCategory,
        expenses: tripExpenses.map((e) => ({
          date: e.createdAt,
          category: e.category,
          description: e.description,
          amount: Number(e.amount),
          currency: e.currency,
          paidBy: e.paidBy,
        })),
      };

      if (input.format === "json") {
        return report;
      } else if (input.format === "csv") {
        // 簡單的 CSV 格式
        const headers = ["日期", "類別", "描述", "金額", "幣種", "支付人"];
        const rows = tripExpenses.map((e) => [
          new Date(e.createdAt).toLocaleDateString(),
          e.category,
          e.description,
          Number(e.amount),
          e.currency,
          e.paidBy,
        ]);

        const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
        return { csv };
      } else {
        // HTML 格式
        const html = `
<html>
  <head>
    <title>旅程花費報告</title>
    <style>
      body { font-family: Arial, sans-serif; margin: 20px; }
      h1 { color: #333; }
      table { border-collapse: collapse; width: 100%; margin-top: 20px; }
      th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
      th { background-color: #4CAF50; color: white; }
      tr:nth-child(even) { background-color: #f2f2f2; }
      .summary { background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
    </style>
  </head>
  <body>
    <h1>旅程花費報告</h1>
    <div class="summary">
      <p><strong>總花費:</strong> ${report.summary.totalExpenses}</p>
      <p><strong>花費筆數:</strong> ${report.summary.expenseCount}</p>
    </div>
    <h2>按類別統計</h2>
    <table>
      <tr><th>類別</th><th>金額</th></tr>
      ${Object.entries(byCategory)
        .map(([cat, amount]) => `<tr><td>${cat}</td><td>${amount}</td></tr>`)
        .join("")}
    </table>
    <h2>詳細花費</h2>
    <table>
      <tr><th>日期</th><th>類別</th><th>描述</th><th>金額</th><th>幣種</th></tr>
      ${tripExpenses
        .map(
          (e) => `
        <tr>
          <td>${new Date(e.createdAt).toLocaleDateString()}</td>
          <td>${e.category}</td>
          <td>${e.description}</td>
          <td>${Number(e.amount)}</td>
          <td>${e.currency}</td>
        </tr>
      `
        )
        .join("")}
    </table>
  </body>
</html>
        `;
        return { html };
      }
    }),

  // 預算檢查與警告
  checkBudget: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        budget: z.number(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const tripExpenses = await db
        .select()
        .from(expenses)
        .where(eq(expenses.tripId, input.tripId));

      const totalSpent = tripExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
      const remaining = input.budget - totalSpent;
      const percentageUsed = (totalSpent / input.budget) * 100;

      return {
        budget: input.budget,
        spent: totalSpent,
        remaining,
        percentageUsed: Math.round(percentageUsed),
        status:
          percentageUsed > 100
            ? "超支"
            : percentageUsed > 80
              ? "即將超支"
              : percentageUsed > 50
                ? "進行中"
                : "充足",
        warning:
          percentageUsed > 100
            ? `已超支 ${Math.round(totalSpent - input.budget)} 元`
            : percentageUsed > 80
              ? `剩餘預算不足 ${Math.round(remaining)} 元`
              : null,
      };
    }),
});
