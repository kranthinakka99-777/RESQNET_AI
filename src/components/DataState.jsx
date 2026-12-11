import { Button, Card, MessageBar, MessageBarBody, MessageBarTitle, Skeleton, SkeletonItem, Title3, Body1 } from '@fluentui/react-components';
import { ArrowClockwiseRegular, MailInboxRegular, WarningRegular } from '@fluentui/react-icons';

export function DataState({ state, onRetry, onEmptyAction, emptyLabel = 'Create an incident report', emptyMessage = 'There are no records to show for this view.' }) {
  if (state.status === 'loading') {
    return <Card className="state-card" aria-label="Loading response data" aria-busy="true">
      <Skeleton aria-hidden="true"><SkeletonItem size={24} /><SkeletonItem /><SkeletonItem /><SkeletonItem /></Skeleton>
    </Card>;
  }
  if (state.status === 'error') {
    return <MessageBar intent="error" className="state-message">
      <WarningRegular />
      <MessageBarBody><MessageBarTitle>Response service unavailable</MessageBarTitle>{state.error}</MessageBarBody>
      <Button icon={<ArrowClockwiseRegular />} onClick={onRetry}>Retry request</Button>
    </MessageBar>;
  }
  if (state.status === 'empty') {
    return <Card className="empty-state" appearance="filled-alternative">
      <span className="empty-state__icon"><MailInboxRegular fontSize={42} /></span>
      <Title3>No response records</Title3>
      <Body1>{emptyMessage}</Body1>
      {onEmptyAction && <Button appearance="primary" onClick={onEmptyAction}>{emptyLabel}</Button>}
    </Card>;
  }
  return null;
}