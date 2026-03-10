import { useMemo } from 'react';
import { makeStyles, Theme } from '@material-ui/core/styles';
import { Box, Chip } from '@material-ui/core';
import { diffLines, Change } from 'diff';
import { InfoCard, EmptyState } from '@backstage/core-components';

const useStyles = makeStyles((theme: Theme) => ({
  root: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  content: {
    flex: 1,
    overflow: 'auto',
    fontFamily: 'monospace',
    fontSize: '0.875rem',
    lineHeight: 1.5,
  },
  diffLine: {
    padding: theme.spacing(0, 2),
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-all',
  },
  addedLine: {
    backgroundColor: '#e6ffed',
    color: '#22863a',
    '&::before': {
      content: '"+ "',
      color: '#22863a',
    },
  },
  removedLine: {
    backgroundColor: '#ffeef0',
    color: '#cb2431',
    textDecoration: 'line-through',
    '&::before': {
      content: '"- "',
      color: '#cb2431',
    },
  },
  unchangedLine: {
    backgroundColor: 'transparent',
    color: theme.palette.text.primary,
    '&::before': {
      content: '"  "',
    },
  },
  emptyState: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  statsContainer: {
    display: 'flex',
    alignItems: 'center',
    '& > *': {
      marginRight: theme.spacing(1),
    },
  },
  addedChip: {
    backgroundColor: '#e6ffed',
    color: '#22863a',
  },
  removedChip: {
    backgroundColor: '#ffeef0',
    color: '#cb2431',
  },
  lineNumber: {
    display: 'inline-block',
    width: 40,
    textAlign: 'right',
    paddingRight: theme.spacing(1),
    marginRight: theme.spacing(1),
    color: theme.palette.text.secondary,
    borderRight: `1px solid ${theme.palette.divider}`,
    userSelect: 'none',
  },
}));

export interface TemplateDiffViewerProps {
  originalTemplate?: string;
  generatedTemplate?: string;
}

interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  lineNumber?: number;
}

export const TemplateDiffViewer = ({
  originalTemplate,
  generatedTemplate,
}: TemplateDiffViewerProps) => {
  const classes = useStyles();

  const getLineClassName = (type: DiffLine['type']) => {
    if (type === 'added') return classes.addedLine;
    if (type === 'removed') return classes.removedLine;
    return classes.unchangedLine;
  };

  const getMissingType = (): 'data' | 'info' | 'field' => {
    if (!originalTemplate && !generatedTemplate) return 'data';
    if (!originalTemplate) return 'field';
    return 'info';
  };

  const getEmptyStateMessage = () => {
    if (!originalTemplate && !generatedTemplate) {
      return 'Provide an existing template and generate a new one to see the diff.';
    }
    if (!originalTemplate) {
      return 'No original template provided. Add one in the chat to see changes.';
    }
    return 'Generate a new template to see the diff.';
  };

  const { diffLines: lines, stats } = useMemo(() => {
    if (!originalTemplate || !generatedTemplate) {
      return { diffLines: [], stats: { added: 0, removed: 0 } };
    }

    const changes: Change[] = diffLines(originalTemplate, generatedTemplate);
    const result: DiffLine[] = [];
    let addedCount = 0;
    let removedCount = 0;
    let lineNumber = 1;

    changes.forEach(change => {
      const changeLines = change.value.split('\n').filter((line, idx, arr) => {
        return idx < arr.length - 1 || line !== '';
      });

      changeLines.forEach(line => {
        if (change.added) {
          result.push({ type: 'added', content: line, lineNumber: lineNumber++ });
          addedCount++;
        } else if (change.removed) {
          result.push({ type: 'removed', content: line });
          removedCount++;
        } else {
          result.push({ type: 'unchanged', content: line, lineNumber: lineNumber++ });
        }
      });
    });

    return {
      diffLines: result,
      stats: { added: addedCount, removed: removedCount },
    };
  }, [originalTemplate, generatedTemplate]);

  const hasDiff = originalTemplate && generatedTemplate;

  const subheader = hasDiff ? (
    <Box className={classes.statsContainer}>
      <Chip
        size="small"
        label={`+${stats.added} added`}
        className={classes.addedChip}
      />
      <Chip
        size="small"
        label={`-${stats.removed} removed`}
        className={classes.removedChip}
      />
    </Box>
  ) : undefined;

  return (
    <InfoCard
      title="Diff View"
      subheader={subheader}
      noPadding
      className={classes.root}
    >
      <Box className={classes.content}>
        {hasDiff ? (
          lines.map((line, index) => (
            <div
              key={index}
              className={`${classes.diffLine} ${getLineClassName(line.type)}`}
            >
              {line.lineNumber !== undefined && (
                <span className={classes.lineNumber}>{line.lineNumber}</span>
              )}
              {line.type === 'removed' && (
                <span className={classes.lineNumber} style={{ color: '#cb2431' }}>
                  -
                </span>
              )}
              {line.content || ' '}
            </div>
          ))
        ) : (
          <Box className={classes.emptyState}>
            <EmptyState
              missing={getMissingType()}
              title="No Diff Available"
              description={getEmptyStateMessage()}
            />
          </Box>
        )}
      </Box>
    </InfoCard>
  );
};
