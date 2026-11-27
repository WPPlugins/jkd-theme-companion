import React, { type ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { __ } from '@wordpress/i18n';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('JkdToolkit SPA error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center min-h-[400px] p-6">
          <Card className="max-w-md w-full">
            <CardContent className="flex flex-col items-center text-center gap-4 py-8">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center">
                <AlertCircle size={24} className="text-red-500" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-gray-900 mb-1">
                  {__( 'Something went wrong', 'jkd-toolkit' )}
                </h2>
                {this.state.error?.message ? (
                  <p className="text-sm text-gray-500">{this.state.error.message}</p>
                ) : null}
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => window.location.reload()}
              >
                {__( 'Reload page', 'jkd-toolkit' )}
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
