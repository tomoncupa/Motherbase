"""MOTHERBASE PHONE, the iPhone Shortcut, built as a file (CLOUD.md, Your iPhone).

Asks for the person's code once, on adding it. Then each run posts the last
days of steps and sleep to their inbox, and says so only when it was refused.
An iPhone takes only a signed Shortcut, and signing needs a Mac signed into
iCloud, so the file goes through HubSign. No code in here.

    py -3 tools/make-shortcut.py out.shortcut
"""
import plistlib, sys, uuid

DB = 'https://motherbase-96011-default-rtdb.asia-southeast1.firebasedatabase.app/phone/'
acts = []


def uid(): return str(uuid.uuid4()).upper()


def add(name, **p):
    p.setdefault('UUID', uid())
    acts.append({'WFWorkflowActionIdentifier': 'is.workflow.actions.' + name, 'WFWorkflowActionParameters': p})
    return p['UUID']


def out(u, name): return {'OutputUUID': u, 'Type': 'ActionOutput', 'OutputName': name}
def att(v): return {'Value': v, 'WFSerializationType': 'WFTextTokenAttachment'}


def text(*parts):
    s, at = '', {}
    for p in parts:
        if isinstance(p, str): s += p
        else: at['{%d, 1}' % len(s)] = p; s += '\ufffc'
    return {'Value': {'string': s, 'attachmentsByRange': at}, 'WFSerializationType': 'WFTextTokenString'}


def find(kind, days, **more):
    return out(add('filter.health.quantity', WFContentItemFilter={
        'WFSerializationType': 'WFContentPredicateTableTemplate',
        'Value': {'WFActionParameterFilterPrefix': 1, 'WFContentPredicateBoundedDate': False,
                  'WFActionParameterFilterTemplates': [
                      {'Bounded': True, 'Operator': 4, 'Property': 'Type', 'Removable': False,
                       'Values': {'Enumeration': {'Value': kind, 'WFSerializationType': 'WFStringSubstitutableState'}}},
                      {'Bounded': True, 'Operator': 1001, 'Property': 'Start Date', 'Removable': True,
                       'Values': {'Number': str(days), 'Unit': 16}}]}},
        WFContentItemSortProperty='Start Date', WFContentItemSortOrder='Oldest First',
        WFContentItemLimitEnabled=False, WFHKSampleFilteringFillMissing=False, **more), 'Health Samples')


def detail(prop):
    return out(add('properties.health.quantity', WFContentItemPropertyName=prop, CustomOutputName=prop,
                   WFInput=att({'Type': 'Variable', 'VariableName': 'Repeat Item'})), prop)


def when(prop, fmt):
    return out(add('format.date', WFDate=text(detail(prop)), WFDateFormatStyle='Custom', WFDateFormat=fmt), 'Formatted Date')


def lines(samples, line):
    g, end = uid(), uid()
    add('repeat.each', GroupingIdentifier=g, WFControlFlowMode=0, WFInput=att(samples))
    add('gettext', WFTextActionText=text(*line()))
    add('repeat.each', GroupingIdentifier=g, WFControlFlowMode=2, UUID=end)
    return out(add('text.combine', WFTextSeparator='New Lines', text=att(out(end, 'Repeat Results'))), 'Combined Text')


def post(code, k, v):
    field = lambda a, b: {'WFItemType': 0, 'WFKey': text(a), 'WFValue': text(b)}
    return out(add('downloadurl', WFURL=text(DB, code, '.json'), WFHTTPMethod='POST', WFHTTPBodyType='JSON', ShowHeaders=False,
                   WFJSONValues={'Value': {'WFDictionaryFieldValueItems': [field('k', k), field('v', v)]},
                                 'WFSerializationType': 'WFDictionaryFieldValue'}), 'Contents of URL')


code = out(add('gettext', WFTextActionText=''), 'Text')
DAY, MIN = 'yyyy-MM-dd', 'yyyy-MM-dd HH:mm'
steps = lines(find('Steps', 8, WFHKSampleFilteringGroupBy='Day'), lambda: [when('Start Date', DAY), ' ', detail('Value')])
said = post(code, 'steps', steps)
# one stretch a line, start|end|stage; phone.js leaves out In Bed and Awake and joins overlaps
sleep = lines(find('Sleep', 5), lambda: [when('Start Date', MIN), '|', when('End Date', MIN), '|', detail('Value')])
post(code, 'sleepspan', sleep)
g = uid()
answer = out(add('gettext', WFTextActionText=text(said)), 'Text')
add('conditional', GroupingIdentifier=g, WFControlFlowMode=0, WFCondition=99, WFConditionalActionString='error',
    WFInput={'Type': 'Variable', 'Variable': att(answer)})
add('notification', WFNotificationActionTitle='Motherbase',
    WFNotificationActionBody='Your steps were not accepted. Check the code at the top of the Motherbase Phone shortcut.',
    WFNotificationActionSound=False)
add('conditional', GroupingIdentifier=g, WFControlFlowMode=2)

plistlib.dump({
    'WFWorkflowActions': acts,
    'WFWorkflowClientVersion': '3100.0.4.2',
    'WFWorkflowMinimumClientVersion': 900,
    'WFWorkflowMinimumClientVersionString': '900',
    'WFWorkflowIcon': {'WFWorkflowIconStartColor': 4274264319, 'WFWorkflowIconGlyphNumber': 59843},
    'WFWorkflowImportQuestions': [{'ActionIndex': 0, 'Category': 'Parameter', 'ParameterKey': 'WFTextActionText',
                                   'DefaultValue': '', 'Text': 'Paste your Motherbase code (Settings, DATA, LIVE SYNC, YOUR IPHONE)'}],
    'WFWorkflowTypes': [], 'WFQuickActionSurfaces': [],
    'WFWorkflowHasOutputFallback': False, 'WFWorkflowHasShortcutInputVariables': False,
    'WFWorkflowInputContentItemClasses': [],
}, open(sys.argv[1], 'wb'), fmt=plistlib.FMT_BINARY)
print(len(acts), 'actions')
