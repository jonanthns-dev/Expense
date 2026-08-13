<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ExpenseController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::get('expenses/summary', [ExpenseController::class, 'summary']);
Route::get('expenses/categories', [ExpenseController::class, 'categories']);
Route::apiResource('expenses', ExpenseController::class);

