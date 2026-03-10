import { makeStyles, Theme } from '@material-ui/core/styles';
import { Box, Chip } from '@material-ui/core';
import LinkIcon from '@material-ui/icons/Link';
import DescriptionIcon from '@material-ui/icons/Description';
import OpenInNewIcon from '@material-ui/icons/OpenInNew';
import {
  EmptyState,
  InfoCard,
  StructuredMetadataTable,
} from '@backstage/core-components';
import { OutputPreviewProps } from './types';

const useStyles = makeStyles((theme: Theme) => ({
  root: {
    width: '100%',
    '& > *': {
      marginBottom: theme.spacing(2),
    },
  },
  templateExpression: {
    fontFamily: 'monospace',
    fontSize: '0.75rem',
    color: theme.palette.info.main,
    backgroundColor: theme.palette.info.light,
    padding: '2px 6px',
    borderRadius: 4,
  },
  linkItem: {
    display: 'flex',
    alignItems: 'center',
    '& > *:first-child': {
      marginRight: theme.spacing(1),
    },
  },
}));

export function OutputPreview({ output }: OutputPreviewProps) {
  const classes = useStyles();

  const hasLinks = output?.links && output.links.length > 0;
  const hasText = output?.text && output.text.length > 0;

  if (!output || (!hasLinks && !hasText)) {
    return (
      <EmptyState
        missing="data"
        title="No output defined"
        description="Consider adding output links to help users navigate after scaffolding completes. Output can include links to the created repository, catalog entity, or documentation."
      />
    );
  }

  const linksMetadata: Record<string, React.ReactNode> = {};
  if (hasLinks) {
    output.links!.forEach((link, index) => {
      const title = link.title || `Link ${index + 1}`;
      linksMetadata[title] = (
        <Box className={classes.linkItem}>
          <OpenInNewIcon fontSize="small" />
          <span className={classes.templateExpression}>
            {link.url || link.entityRef || 'No URL defined'}
          </span>
          {link.icon && (
            <Chip
              size="small"
              label={`icon: ${link.icon}`}
              variant="outlined"
              style={{ marginLeft: 8 }}
            />
          )}
        </Box>
      );
    });
  }

  const textMetadata: Record<string, React.ReactNode> = {};
  if (hasText) {
    output.text!.forEach((item, index) => {
      const title = item.title || `Output ${index + 1}`;
      textMetadata[title] = (
        <span className={classes.templateExpression}>
          {item.content || 'No content'}
        </span>
      );
    });
  }

  return (
    <Box className={classes.root}>
      {hasLinks && (
        <InfoCard
          title="Output Links"
          titleTypographyProps={{ variant: 'subtitle1' }}
          icon={<LinkIcon />}
        >
          <StructuredMetadataTable metadata={linksMetadata} />
        </InfoCard>
      )}

      {hasText && (
        <InfoCard
          title="Output Text"
          titleTypographyProps={{ variant: 'subtitle1' }}
          icon={<DescriptionIcon />}
        >
          <StructuredMetadataTable metadata={textMetadata} />
        </InfoCard>
      )}
    </Box>
  );
}
