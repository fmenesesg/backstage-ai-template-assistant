import { useState, useEffect, useMemo } from 'react';
import { makeStyles, Theme } from '@material-ui/core/styles';
import { Box, Chip, IconButton, Tooltip, Grid, Typography } from '@material-ui/core';
import RefreshIcon from '@material-ui/icons/Refresh';
import {
  TabbedCard,
  CardTab,
  CodeSnippet,
  EmptyState,
  StatusOK,
  StatusError,
  StructuredMetadataTable,
  InfoCard,
} from '@backstage/core-components';
import { parseTemplateYaml, getTotalFieldCount } from './TemplateParser';
import { ParametersPreview } from './ParametersPreview';
import { StepsPreview } from './StepsPreview';
import { OutputPreview } from './OutputPreview';
import { DryRunPanel } from './DryRunPanel';
import { TemplatePlaygroundProps, ParsedTemplate } from './types';

const useStyles = makeStyles((theme: Theme) => ({
  root: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing(1, 2),
    borderBottom: `1px solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.background.paper,
    flexWrap: 'wrap',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    '& > *': {
      marginRight: theme.spacing(1),
      marginBottom: theme.spacing(0.5),
    },
  },
  templateName: {
    fontWeight: 500,
  },
  validChip: {
    backgroundColor: theme.palette.success.light,
    color: theme.palette.success.contrastText,
  },
  invalidChip: {
    backgroundColor: theme.palette.error.light,
    color: theme.palette.error.contrastText,
  },
  tabContent: {
    flex: 1,
    overflow: 'auto',
    padding: theme.spacing(2),
  },
  emptyState: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  errorList: {
    marginTop: theme.spacing(1),
    padding: theme.spacing(1),
    backgroundColor: theme.palette.error.light,
    borderRadius: theme.shape.borderRadius,
    marginLeft: theme.spacing(2),
    marginRight: theme.spacing(2),
  },
  tagsContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    marginTop: theme.spacing(1),
    '& > *': {
      marginRight: theme.spacing(0.5),
      marginBottom: theme.spacing(0.5),
    },
  },
  summaryCard: {
    height: '100%',
  },
  codeSection: {
    '& pre': {
      margin: 0,
      maxHeight: 'calc(100vh - 400px)',
      overflow: 'auto',
    },
  },
}));

function buildMetadataObject(template: ParsedTemplate): Record<string, string | React.ReactNode> {
  const { metadata, spec } = template;
  const result: Record<string, string | React.ReactNode> = {
    Name: metadata.name || '-',
    Title: metadata.title || '-',
    Type: spec.type || '-',
    Owner: spec.owner || '-',
  };

  if (metadata.description) {
    result.Description = metadata.description;
  }

  return result;
}

export function TemplatePlayground({ templateYaml, onRefresh }: TemplatePlaygroundProps) {
  const classes = useStyles();
  const [parsedTemplate, setParsedTemplate] = useState<ParsedTemplate | null>(null);

  useEffect(() => {
    if (templateYaml) {
      const parsed = parseTemplateYaml(templateYaml);
      setParsedTemplate(parsed);
    } else {
      setParsedTemplate(null);
    }
  }, [templateYaml]);

  const totalFieldCount = useMemo(() => {
    if (!parsedTemplate) return 0;
    return getTotalFieldCount(parsedTemplate.spec.parameters);
  }, [parsedTemplate]);

  const metadataObject = useMemo(() => {
    if (!parsedTemplate) return {};
    return buildMetadataObject(parsedTemplate);
  }, [parsedTemplate]);

  if (!templateYaml || !parsedTemplate) {
    return (
      <Box className={classes.emptyState}>
        <EmptyState
          missing="data"
          title="No Template Loaded"
          description="Select an existing template or generate one with AI to preview it here."
        />
      </Box>
    );
  }

  const { metadata, spec, valid, errors } = parsedTemplate;

  const headerContent = (
    <Box className={classes.header}>
      <Box className={classes.headerLeft}>
        <Typography className={classes.templateName} variant="subtitle1">
          {metadata.title || metadata.name || 'Untitled Template'}
        </Typography>
        <Chip
          size="small"
          icon={valid ? <StatusOK /> : <StatusError />}
          label={valid ? 'Valid' : `${errors.length} errors`}
          className={valid ? classes.validChip : classes.invalidChip}
        />
        {spec.type && (
          <Chip size="small" label={spec.type} variant="outlined" />
        )}
      </Box>
      {onRefresh && (
        <Tooltip title="Refresh template">
          <IconButton
            size="small"
            onClick={onRefresh}
            aria-label="Refresh template"
          >
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );

  return (
    <Box className={classes.root}>
      {headerContent}

      {!valid && errors.length > 0 && (
        <Box className={classes.errorList} role="alert">
          <Typography variant="caption" color="error">
            Validation errors:
          </Typography>
          <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
            {errors.map((error, index) => (
              <li key={index}>
                <Typography variant="caption" color="error">
                  {error}
                </Typography>
              </li>
            ))}
          </ul>
        </Box>
      )}

      <TabbedCard title="">
        <CardTab label="Overview">
          <Box className={classes.tabContent}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <InfoCard title="Template Metadata" noPadding={false}>
                  <StructuredMetadataTable metadata={metadataObject} />
                  {metadata.tags && metadata.tags.length > 0 && (
                    <Box className={classes.tagsContainer}>
                      {metadata.tags.map(tag => (
                        <Chip key={tag} size="small" label={tag} />
                      ))}
                    </Box>
                  )}
                </InfoCard>
              </Grid>
              <Grid item xs={12} sm={6}>
                <InfoCard title="Parameters Summary" className={classes.summaryCard}>
                  <Typography variant="h4" color="primary">
                    {spec.parameters.length}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    form steps with {totalFieldCount} total fields
                  </Typography>
                </InfoCard>
              </Grid>
              <Grid item xs={12} sm={6}>
                <InfoCard title="Steps Summary" className={classes.summaryCard}>
                  <Typography variant="h4" color="primary">
                    {spec.steps.length}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    actions to execute
                  </Typography>
                </InfoCard>
              </Grid>
            </Grid>
          </Box>
        </CardTab>

        <CardTab label={`Parameters (${spec.parameters.length})`}>
          <Box className={classes.tabContent}>
            <ParametersPreview parameters={spec.parameters} />
          </Box>
        </CardTab>

        <CardTab label={`Steps (${spec.steps.length})`}>
          <Box className={classes.tabContent}>
            <StepsPreview steps={spec.steps} />
          </Box>
        </CardTab>

        <CardTab label="Output">
          <Box className={classes.tabContent}>
            <OutputPreview output={spec.output} />
          </Box>
        </CardTab>

        <CardTab label="YAML">
          <Box className={classes.tabContent}>
            <Box className={classes.codeSection}>
              <CodeSnippet
                text={templateYaml}
                language="yaml"
                showLineNumbers
                showCopyCodeButton
              />
            </Box>
          </Box>
        </CardTab>

        <CardTab label="Dry Run">
          <Box className={classes.tabContent}>
            <DryRunPanel template={parsedTemplate} />
          </Box>
        </CardTab>
      </TabbedCard>
    </Box>
  );
}
