<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
          $expenses = Expense::latest()->get();

        return response()->json([
            'success' => true,
            'data' => $expenses
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
        'name' => 'required|string|max:255',
        'amount' => 'required|numeric|min:0',
        'category' => 'required|string|max:100',
        'date' => 'required|date',
        'note' => 'nullable|string',
    ]);

    $expense = Expense::create($validated);

    return response()->json([
        'success' => true,
        'message' => 'Pengeluaran berhasil ditambahkan',
        'data' => $expense
    ], 201);
    }

    /**
     * Display the specified resource.
     */
   public function show(Expense $expense)
{
    return response()->json([
        'success' => true,
        'data' => $expense
    ]);
}

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Expense $expense)
    {
        $validated = $request->validate([
        'name' => 'required|string|max:255',
        'amount' => 'required|numeric|min:0',
        'category' => 'required|string|max:100',
        'date' => 'required|date',
        'note' => 'nullable|string',
    ]);

    $expense->update($validated);

    return response()->json([
        'success' => true,
        'message' => 'Pengeluaran berhasil diperbarui',
        'data' => $expense
    ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Expense $expense)
{
    $expense->delete();

    return response()->json([
        'success' => true,
        'message' => 'Pengeluaran berhasil dihapus'
    ]);
}

public function summary()
{
    $totalExpenses = Expense::sum('amount');

    $todayExpenses = Expense::whereDate('date', today())
        ->sum('amount');

    $thisMonthExpenses = Expense::whereMonth('date', now()->month)
        ->whereYear('date', now()->year)
        ->sum('amount');

    return response()->json([
        'success' => true,
        'data' => [
            'total_expenses' => $totalExpenses,
            'today_expenses' => $todayExpenses,
            'this_month_expenses' => $thisMonthExpenses,
        ]
    ]);
}

public function categories()
{
    $categories = Expense::select('category')
        ->selectRaw('SUM(amount) as total')
        ->groupBy('category')
        ->orderByDesc('total')
        ->get();

    return response()->json([
        'success' => true,
        'data' => $categories
    ]);
}
}
