declare module 'react-router-dom' {
 import React from 'react';
 export const Link: any;
 export function useLocation(): { pathname: string };
 export function useParams(): Record<string,string>;
 const Router: any;
 export default Router;
}
