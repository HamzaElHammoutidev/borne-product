import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export const StatsCardSkeleton = () => {
  return (
    <div className="flex flex-col gap-0.5 animate-pulse">
      <Skeleton className="h-3 w-24 bg-gray-200" />
      <Skeleton className="h-8 w-16 bg-gray-200" />
    </div>
  );
};

export const ClientTableSkeleton = () => {
  return (
    <div className="space-y-6">
      {/* Stats Skeleton */}
      <div className="flex flex-wrap gap-6">
        <StatsCardSkeleton />
        <StatsCardSkeleton />
        <StatsCardSkeleton />
      </div>

      {/* Search and Filters Skeleton */}
      <div className="bg-card rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <Skeleton className="h-11 flex-1 bg-gray-200" />
          <div className="flex gap-2">
            <Skeleton className="h-11 w-24 bg-gray-200" />
            <Skeleton className="h-11 w-11 bg-gray-200" />
          </div>
        </div>
      </div>

      {/* Table Skeleton */}
      <div className="bg-card rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4">
          {/* Table Header */}
          <div className="flex gap-4 pb-4 border-b border-gray-100">
            <Skeleton className="h-5 w-32 bg-gray-200" />
            <Skeleton className="h-5 w-24 bg-gray-200" />
            <Skeleton className="h-5 w-40 bg-gray-200" />
            <Skeleton className="h-5 w-28 bg-gray-200" />
            <Skeleton className="h-5 w-48 bg-gray-200" />
            <Skeleton className="h-5 w-24 bg-gray-200" />
            <Skeleton className="h-5 w-20 bg-gray-200" />
          </div>
          
          {/* Table Rows */}
          {Array.from({ length: 5 }).map((_, idx) => (
            <div 
              key={idx} 
              className="flex gap-4 py-4 border-b border-gray-50 animate-pulse"
              style={{ animationDelay: `${idx * 100}ms` }}
            >
              <Skeleton className="h-5 w-32 bg-gray-200" />
              <Skeleton className="h-5 w-24 bg-gray-200" />
              <Skeleton className="h-5 w-40 bg-gray-200" />
              <Skeleton className="h-5 w-28 bg-gray-200" />
              <Skeleton className="h-5 w-48 bg-gray-200" />
              <Skeleton className="h-5 w-24 bg-gray-200" />
              <Skeleton className="h-5 w-8 bg-gray-200 rounded-full" />
            </div>
          ))}
        </div>
      </div>

      {/* Pagination Skeleton */}
      <div className="flex justify-between items-center bg-card rounded-xl shadow-sm border border-gray-100 p-5">
        <Skeleton className="h-5 w-48 bg-gray-200" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 bg-gray-200" />
          <Skeleton className="h-9 w-9 bg-gray-200" />
          <Skeleton className="h-9 w-9 bg-gray-200" />
          <Skeleton className="h-9 w-9 bg-gray-200" />
          <Skeleton className="h-9 w-9 bg-gray-200" />
        </div>
      </div>
    </div>
  );
};

export default ClientTableSkeleton;

