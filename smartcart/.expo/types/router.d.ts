/* eslint-disable */
import * as Router from 'expo-router';

export * from 'expo-router';

declare module 'expo-router' {
  export namespace ExpoRouter {
    export interface __routes<T extends string = string> extends Record<string, unknown> {
      StaticRoutes: `/` | `/(tabs)` | `/(tabs)/` | `/(tabs)/cart` | `/(tabs)/dashboard` | `/(tabs)/scan` | `/_sitemap` | `/admin` | `/admin/metrics` | `/admin/products` | `/admin/transactions` | `/cart` | `/dashboard` | `/payment` | `/receipt` | `/scan` | `/weight-verification`;
      DynamicRoutes: `/product/${Router.SingleRoutePart<T>}`;
      DynamicRouteTemplate: `/product/[id]`;
    }
  }
}
