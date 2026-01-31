import { useMutation } from '@tanstack/react-query';
import { submitReport, SubmitReportParams } from '../client';

/**
 * Hook to submit a report
 */
export function useSubmitReport() {
    return useMutation({
        mutationFn: (data: SubmitReportParams) => submitReport(data),
    });
}
